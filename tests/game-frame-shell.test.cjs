const test = require('node:test');
const assert = require('node:assert/strict');
const frame = require('../game-frame-shell.js');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.resolve(__dirname, '../game-frame-shell.js'), 'utf8');

test('common game frame formats concise start metadata', () => {
  assert.deepEqual(frame.formatMetadata({
    input:['touch','keyboard'],
    sessionMinutes:15,
    difficulty:'medium',
    players:['solo','local2']
  }), [
    { icon:'🎮', label:'터치 · 키보드' },
    { icon:'⏱️', label:'약 15분' },
    { icon:'◆', label:'보통' },
    { icon:'👥', label:'혼자 · 2인' }
  ]);
});

test('common game frame exposes start, retry, error and state APIs', () => {
  assert.equal(frame.LOAD_TIMEOUT_MS, 15000);
  for (const name of ['open','start','reload','showError','cancel','reset','isPending','isPlaying','getState']) {
    assert.equal(typeof frame[name], 'function', `${name} must be available`);
  }
  assert.equal(frame.getState().status, 'idle');
});


test('common game frame silences child and shared audio before iframe disposal', () => {
  assert.match(source, /function\s+silenceFrameAudio\s*\(/);
  assert.match(source, /kidscade:game-exit/);
  assert.match(source, /querySelectorAll\?\.\('audio,video'\)/);
  assert.match(source, /KidscadeAudio\?\.stopAll/);
  assert.match(source, /silenceFrameAudio\(refs\.iframe, 'reset'\)/);
  assert.match(source, /silenceFrameAudio\(refs\.iframe, 'reload'\)/);
});

test('game frame reports actual readiness and returns failed active sessions through the common close path', () => {
  assert.match(source, /kidscade:game-frame-playing/);
  assert.match(source, /kidscade:game-stage-cancel/);
  const lobby = fs.readFileSync(path.resolve(__dirname, '../index_base.html'), 'utf8');
  assert.match(lobby, /playReadyTime/);
  assert.match(lobby, /addEventListener\('kidscade:game-frame-playing'/);
  assert.match(lobby, /addEventListener\('kidscade:game-stage-cancel'/);
});


test('season board renders private personal records and rejects stale responses on account switch or close', async () => {
  const vm=require('node:vm');
  const selectors=['rows','status','self','lifetime','join','withdraw','retry','scope','period'];
  const node=()=>({hidden:false,textContent:'',children:[],replaceChildren(){this.children=[];},append(...nodes){this.children.push(...nodes);},appendChild(n){this.children.push(n);}});
  const nodes=Object.fromEntries(selectors.map(key=>['[data-board-'+key+']',node()]));
  const get=key=>nodes['[data-board-'+key+']'];
  get('scope').value='global';get('period').value='current';
  const board={hidden:false,open:true,querySelector:s=>nodes[s],querySelectorAll:s=>s.split(',').map(key=>nodes[key])};
  const pending=[];
  const account={role:'student',loginId:'fixture'};
  const root={KidscadeAccount:{account},document:{createElement:node},fetch:()=>new Promise(resolve=>pending.push(resolve))};
  const code=source.slice(source.indexOf('  function clearSeasonBoard('),source.indexOf('  function renderIntro('));
  const context={root,URLSearchParams,Date};
  vm.runInNewContext("let boardRevision=0,status='intro',current={game:{id:'high_bridge_builder'}};"+code+";this.load=loadSeasonBoard;this.clear=clearSeasonBoard;",context);
  const data={ok:true,season:{title:'겨울 왕국',end:Date.now()+86400000},unit:'별',participantCount:1,participating:true,hasParticipation:true,personalBest:1,lifetimeBest:6,top:[{rank:1,alias:'새싹-ABC',score:1,self:true}],self:{rank:1,score:1}};
  const resolve=(body=data,ok=true)=>pending.shift()({ok,json:async()=>body});
  const stale=context.load(board);
  root.KidscadeAccount.account={role:'student',loginId:'other'};
  context.clear(board);resolve();await stale;
  assert.equal(get('rows').children.length,0);
  const fresh=context.load(board);resolve();await fresh;
  assert.equal(get('rows').children.length,1);
  assert.equal(get('rows').children[0].children[1].textContent,'새싹-ABC (나)');
  assert.match(get('lifetime').textContent,/6 별/);
  assert.equal(get('withdraw').hidden,false);
  const closed=context.load(board);board.open=false;resolve();await closed;
  assert.equal(get('rows').children.length,0);
  board.open=true;
  const failed=context.load(board);resolve({},false);await failed;
  assert.equal(get('retry').hidden,false);
  assert.match(get('status').textContent,/게임은 그대로 시작/);
  root.KidscadeAccount.account=null;
  await context.load(board);
  assert.equal(pending.length,0);
  assert.match(get('status').textContent,/로그인/);
  assert.equal(get('lifetime').textContent,'');
});
