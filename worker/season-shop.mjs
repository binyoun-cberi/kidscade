import {seasonAt,seasonProfile} from './seasons.mjs';

const catalog=[
  {id:'cape',name:'별빛 망토',price:200,term:'구매 후 30일'},
  {id:'orbit',name:'시즌 별자리',price:300,term:'이번 시즌 종료까지'},
  {id:'crown',name:'챔피언 왕관',price:0,term:'시즌 누적 1,000 SP 달성 · 영구'}
];
const reply=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store'}});

// Attendance is server-dated and separate from competitive scores.
export async function attendancePoints(db,student,current,previous=current){
  try {
    const {results}=await db.prepare(`SELECT season,SUM(points) total FROM season_attendance
      WHERE student_id=? AND season IN (?,?) GROUP BY season`).bind(student,current,previous).all();
    return new Map(results.map(row=>[row.season,row.total]));
  } catch(error) {
    // Keep existing purchases and profile reads available before migration 0026.
    if(/no such table: (?:main\.)?season_attendance\b/i.test(String(error?.message)))return new Map();
    throw error;
  }
}

export async function shop(request,db,student,now=Date.now()){
  const season=seasonAt(now);
  const {id}=season;
  if(request.method==='GET'&&request.headers.get('x-kidscade-outfit')==='1'){
    const worn=await wornItem(db,student);
    const product=catalog.find(p=>p.id===worn?.item);
    return reply({ok:true,now,items:product?[{...product,theme:worn.theme,expires:worn.expires,worn:true}]:[]});
  }
  let input,item;
  if(request.method==='POST'){
    if(request.headers.get('origin')!==new URL(request.url).origin||
       !/^application\/json\b/i.test(request.headers.get('content-type')||''))return reply({ok:false},403);
    input=await request.json().catch(()=>null);
    if(input?.action==='attendance'){
      const day=new Date(now+9*3600000).toISOString().slice(0,10);
      const grant=await db.prepare(`INSERT INTO season_attendance(student_id,season,day,points)
        VALUES(?,?,?,3) ON CONFLICT(student_id,season,day) DO NOTHING RETURNING points`)
        .bind(student,id,day).first();
      return reply({ok:true,day,delta:grant?.points||0});
    }
    item=catalog.find(x=>x.id===input?.item);
    if(!item||input.season!==id||!['buy','wear','remove'].includes(input.action))return reply({ok:false},400);
  }else if(request.method!=='GET')return reply({ok:false},405);

  const rows=await db.prepare(`SELECT season,game_id,SUM(value) best FROM season_bests
    WHERE student_id=? AND season=? GROUP BY game_id`).bind(student,id).all();
  const bonus=await attendancePoints(db,student,id);
  const earned=seasonProfile(season,rows.results).earned+(bonus.get(id)||0);
  if(input?.action==='buy'){
    if(item.id==='crown'&&earned<1000)return reply({ok:false},403);
    const expires=item.id==='cape'?now+30*86400000:item.id==='orbit'?season.end:null;
    // One statement serializes competing purchases. Earnings only increase within the season.
    await db.prepare(`INSERT OR IGNORE INTO season_orders(student_id,season,item,price,bought,expires)
      SELECT ?,?,?,?,?,? WHERE
        (SELECT COALESCE(SUM(price),0) FROM season_orders WHERE student_id=? AND season=?) + ? <= ?
        AND NOT EXISTS(SELECT 1 FROM season_orders WHERE student_id=? AND item=?
          AND (expires IS NULL OR expires>?))`)
      .bind(student,id,item.id,item.price,now,expires,student,id,item.price,earned,student,item.id,now).run();
  }else if(input?.action==='wear'){
    await db.prepare(`INSERT INTO season_outfit(student_id,item,bought)
      SELECT student_id,item,bought FROM season_orders WHERE student_id=? AND item=?
        AND (expires IS NULL OR expires>?)
      ON CONFLICT(student_id) DO UPDATE SET item=excluded.item,bought=excluded.bought`)
      .bind(student,item.id,now).run();
  }else if(input){
    await db.prepare('DELETE FROM season_outfit WHERE student_id=? AND item=?').bind(student,item.id).run();
  }

  const {results}=await db.prepare(`SELECT o.item,o.season,o.price,o.expires,s.item AS worn
    FROM season_orders o LEFT JOIN season_outfit s ON s.student_id=o.student_id AND s.bought=o.bought
    WHERE o.student_id=? AND (o.season=? OR o.expires IS NULL OR o.expires>?)`)
    .bind(student,id,now).all();
  const spent=results.reduce((sum,r)=>sum+(r.season===id?r.price:0),0);
  const items=catalog.map(product=>{
    const owned=results.find(r=>r.item===product.id&&(r.expires===null||r.expires>now));
    const used=results.some(r=>r.item===product.id&&r.season===id);
    const theme=Number((owned?.season||id).split('-')[1]);
    return {...product,theme,owned:!!owned,worn:owned?.worn===product.id,expires:owned?.expires??null,
      used,available:!used&&!owned&&earned-spent>=product.price&&(product.id!=='crown'||earned>=1000)};
  });
  const changed=items.find(r=>r.id===item?.id);
  const ok=!input||(input.action==='buy'?changed.owned:input.action==='wear'?changed.worn:!changed.worn);
  return reply({ok,season:id,title:season.title,now,earned,spent,balance:earned-spent,items},ok?200:409);
}

export async function wornItem(db,student){
  return db.prepare(`SELECT o.item,o.expires,CAST(substr(o.season,-1) AS INTEGER) AS theme FROM season_outfit s JOIN season_orders o
    ON s.student_id=o.student_id AND s.item=o.item AND s.bought=o.bought
    WHERE s.student_id=? AND (o.expires IS NULL OR o.expires>?)`).bind(student,Date.now()).first();
}
