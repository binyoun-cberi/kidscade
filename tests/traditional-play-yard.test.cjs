const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),dir=path.join(root,'games','toddler_traditional_play_yard');
const E=require('../games/toddler_traditional_play_yard/festival-engine.js');
const html=fs.readFileSync(path.join(dir,'우리나라 전통놀이 마당.html'),'utf8'),game=fs.readFileSync(path.join(dir,'festival-game.js'),'utf8'),art=fs.readFileSync(path.join(dir,'festival-art.js'),'utf8');
test('catalog and new canvas entry',()=>{const g=JSON.parse(fs.readFileSync(path.join(root,'data','games.json'),'utf8')).games.find(g=>g.id==='toddler_traditional_play_yard');assert.equal(g.age,'toddler');assert.equal(g.genre,'sports');assert.equal(g.difficulty,'easy');assert.match(g.href,/html\?v=6$/);assert.match(html,/canvas id="yard"/);assert.match(html,/game-avatar-bridge/);assert.match(game,/kidscade_game_v2:toddler_traditional_play_yard:yard/);assert.match(game,/wardrobe_goal/);assert.doesNotThrow(()=>new Function(game));assert.doesNotThrow(()=>new Function(art))});
test('old save and exactly one mastery event, repeat reward',()=>{const s=E.cleanSave({stamps:['tuho','tuho','jegi'],coins:9,soundOn:false});assert.deepEqual(s.stamps,['tuho','jegi']);assert.equal(s.coins,9);assert.equal(s.soundOn,false);assert.deepEqual(E.award(s,'hop'),{first:true,mastery:true});assert.deepEqual(E.award(s,'hop'),{first:false,mastery:false});assert.equal(s.coins,13);assert.equal(E.award(s,'unknown'),null)});
test('free movement, map boundaries and blocking scenery',()=>{let p={x:90,y:250,dir:1};for(let i=0;i<100;i++)E.move(p,-1,0,.016);assert.ok(p.x>=79);assert.equal(p.dir,-1);p={x:240,y:125,dir:1};for(let i=0;i<100;i++)E.move(p,0,-1,.016);assert.ok(p.y>=119);assert.equal(E.nearest({x:105,y:175}).id,'tuho');assert.equal(E.nearest({x:240,y:205}),null)});
function flight(s){assert.equal(E.launch(s),true);let r;for(let i=0;i<500&&!r;i++)r=E.stepThrow(s,1/120);return r}
test('tuho ballistic trajectory can miss, hit both targets and finish',()=>{const s=E.tuho();s.power=.1;assert.equal(flight(s),'miss');s.power=.5;assert.equal(flight(s),'hit');s.aim=-5.3;assert.equal(flight(s),'hit');assert.equal(s.done,true);assert.equal(E.launch(s),false)});
test('jegi requires position and falling kick window, five consecutive kicks',()=>{const s=E.jegi();assert.equal(E.kick(s,'L'),false);let attempts=0;for(let i=0;i<5000&&!s.done;i++){E.stepJegi(s,1/120,Math.abs(s.jx-s.x)>3?Math.sign(s.jx-s.x):0);if(E.readyKick(s)){assert.equal(E.kick(s,attempts++%2?'R':'L'),true)}}assert.equal(s.score,5);assert.equal(s.done,true);assert.equal(E.kick(s,'L'),false)});
test('jegi drop resets streak, distant kick misses',()=>{const s=E.jegi();s.score=2;s.z=20;s.vz=-50;s.jx=400;assert.equal(E.kick(s,'R'),false);for(let i=0;i<100;i++)E.stepJegi(s,1/120,0);assert.equal(s.score,0)});
test('hop stone misses, skip target on outward and return, three rounds',()=>{const s=E.hop();assert.equal(E.throwStone(s,2),true);assert.equal(E.stepHop(s,.5),'miss');for(let n=1;n<=3;n++){assert.equal(s.target,n);assert.equal(E.throwStone(s,n),true);assert.equal(E.stepHop(s,.5),'stone');assert.equal(E.hopJump(s,n),false);const route=E.routeFor(n);assert.ok(!route.includes(n));assert.equal(route.at(-1),0);for(const cell of route){assert.equal(E.hopJump(s,cell),true);assert.ok(E.stepHop(s,.31))}}assert.equal(s.done,true)});

test('all four scenes render finite coordinates and cache static backgrounds',()=>{let created=0,calls=0;const ctx=()=>new Proxy({measureText:s=>({width:String(s).length*7})},{get:(o,k)=>k in o?o[k]:(...args)=>{assert.ok(!args.some(x=>typeof x==='number'&&!Number.isFinite(x)));calls++}});const win={FestivalEngine:E},doc={createElement:()=>{created++;return{getContext:()=>ctx()}}};new Function('window','document',art)(win,doc);const A=win.FestivalArt,g=ctx();for(let i=0;i<2;i++){A.world(g,E.spots,{x:240,y:207,dir:1},1,true,E.cleanSave({}));const t=E.tuho();E.launch(t);E.stepThrow(t,.03);A.drawTuho(g,t,1);A.drawJegi(g,E.jegi(),1,.1);const h=E.hop();E.throwStone(h,1);E.stepHop(h,.45);E.hopJump(h,2);E.stepHop(h,.15);A.drawHop(g,h,1)}assert.equal(created,4);assert.ok(calls>100)});

test('local coin shop retains old savings and rejects repeat or unaffordable purchases',()=>{let s=E.cleanSave({stamps:['tuho'],coins:7,decor:['flowers','flowers','unknown']});assert.deepEqual(s.decor,['flowers']);assert.equal(E.buyDecor(s,'flowers'),false);assert.equal(E.buyDecor(s,'lanterns'),true);assert.equal(s.coins,3);assert.equal(E.buyDecor(s,'pavilion'),false);assert.deepEqual(E.cleanSave(s).decor,['flowers','lanterns']);assert.deepEqual(s.stamps,['tuho'])});
test('villagers stay close to the interaction point, visitors stay in bounds',()=>{for(let t=0;t<60;t+=.2){for(let i=0;i<E.spots.length;i++){let s=E.spots[i],p=E.resident(s,t,i);assert.ok(E.free(p.x,p.y));assert.ok(Math.hypot(p.x-s.x,p.y-s.y)<=15)}for(let i=0;i<2;i++){let p=E.visitor(i,t);assert.ok(E.free(p.x,p.y))}}});
test('throw drag and predicted landing match actual physics with beginner assistance',()=>{const s=E.tuho();Object.assign(s,E.pullAim(0,38));assert.equal(s.power,.5);const q=E.predict(s);assert.equal(flight(s),'hit');assert.ok(Math.hypot(q.x-s.landing.x,q.y-s.landing.y)<.02);const s2=E.tuho(),radius=E.tolerance(s2);s2.misses=4;assert.ok(E.tolerance(s2)>radius);assert.ok(E.tolerance(s2)<=30);assert.equal(E.pullAim(300,300).aim,-35);assert.equal(E.pullAim(300,300).power,1)});
test('jegi beginner timing assistance does not grant automatic kicks',()=>{const s=E.jegi();s.z=71;s.vz=-30;assert.equal(E.readyKick(s),false);s.misses=2;assert.equal(E.readyKick(s),true);s.jx=400;assert.equal(E.readyKick(s),false)});

test('world dialogue and shop, cancelled drag and release use real game event handlers',()=>{
 const nodes=new Map(),events=new Map(),frames=new Map();let clock=0,raf=0,saved=JSON.stringify({coins:8});
 const el=(tag='DIV')=>{const listeners=new Map();return{set id(v){nodes.set(v,this)},tagName:tag,hidden:false,disabled:false,textContent:'',children:[],style:{},classList:{add(){}},focus(){},append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},addEventListener(k,fn){listeners.set(k,fn)},emit(k,e={}){listeners.get(k)?.({pointerId:1,preventDefault(){},...e})},setPointerCapture(){}}};
 const g={};
 const doc={hidden:false,getElementById(id){if(!nodes.has(id))nodes.set(id,el());return nodes.get(id)},createElement(tag){return el(tag.toUpperCase())},addEventListener(k,fn){events.set(k,fn)}};
 const canvas=doc.getElementById('yard');canvas.getContext=()=>g;canvas.getBoundingClientRect=()=>({left:0,top:0,width:480,height:320});
 const win={FestivalEngine:E,FestivalArt:{world(){},drawTuho(){},drawJegi(){},drawHop(){}},KidscadeGame:{start(){}},addEventListener(k,fn){events.set(k,fn)}};
 const storage={getItem:()=>saved,setItem:(k,v)=>{saved=v}};
 new Function('window','document','localStorage','performance','requestAnimationFrame','cancelAnimationFrame','parent','location',game)(win,doc,storage,{now:()=>clock},fn=>{frames.set(++raf,fn);return raf},id=>frames.delete(id),win,{origin:'https://example.test'});
 const tick=(n=1)=>{for(let i=0;i<n;i++){clock+=33;const tasks=[...frames.values()];frames.clear();tasks.forEach(fn=>fn(clock))}};
 const get=id=>doc.getElementById(id),button=(id,label)=>get(id).children.find(b=>b.textContent===label);
 button('controls','장식 상점').onclick();assert.equal(get('conversation').hidden,false);
 button('conversationActions','꽃 화단 · 3엽전').onclick();assert.equal(JSON.parse(saved).coins,5);assert.deepEqual(JSON.parse(saved).decor,['flowers']);assert.equal(button('conversationActions','꽃 화단 · 설치 완료').disabled,true);
 get('conversationClose').onclick();assert.equal(get('conversation').hidden,true);
 canvas.emit('pointerdown',{clientX:105,clientY:160});tick(100);
 assert.equal(get('conversationTitle').textContent,'나무 아저씨');
 button('conversationActions','도전하기').onclick();assert.equal(get('sceneTitle').textContent,'투호');
 canvas.emit('pointerdown',{clientX:240,clientY:251});canvas.emit('pointermove',{clientX:240,clientY:289});canvas.emit('pointercancel');tick();
 assert.equal(button('controls','던지기').disabled,false);
 canvas.emit('pointerdown',{clientX:240,clientY:251});canvas.emit('pointermove',{clientX:240,clientY:289});canvas.emit('pointerup',{clientX:240,clientY:289});tick();
 assert.equal(button('controls','던지기').disabled,true);tick(65);
 assert.match(get('instruction').textContent,/쏙!/);
 assert.equal(JSON.parse(saved).coins,5);
});
