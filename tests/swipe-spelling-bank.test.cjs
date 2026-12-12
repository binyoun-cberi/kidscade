'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const h=read('마춤뻡 뀌주.html');
const extract=(x,y)=>{const start=h.indexOf(x),end=h.indexOf(y,start);assert.ok(start>=0&&end>start);return h.slice(start,end);};
const source=read('data/spelling-quiz-expanded.js')+'\n'+read('data/spelling-quiz-context.js')+'\n'+extract('const CATEGORY_ALIASES','const ROUND_SIZE')+'\nconst ROUND_SIZE=20;let selectedCategory="전체";\n'+extract('function shuffle(','function getMistakes(')+'\n'+extract('function buildRound(','function updateBankCount(')+'\nreturn {bank:QUESTION_BANK,round:(bank,cat)=>{selectedCategory=cat;return buildRound(bank)}};';
const {bank,round}=Function('window',source)({});
test('quiz scripts compile and context bank is loaded',()=>{
  assert.ok(h.includes('data/spelling-quiz-context.js'));
  for(const m of h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(()=>Function(m[1]));
  assert.ok(bank.length>=1650);
});
test('questions have distinct answers, valid metadata and no placeholder residue',()=>{
  const answers=new Set(bank.map(q=>q.c));
  assert.equal(answers.size,bank.length);
  for(const q of bank){
    assert.ok(q.c&&q.w&&q.explain&&q.category&&q.family);
    assert.ok(['기초','기본','도전'].includes(q.difficulty));
    assert.notEqual(q.c,q.w);
    assert.ok(!answers.has(q.w),'distractor also appears as correct answer: '+q.w);
    assert.equal(q.c,q.c.trim());assert.equal(q.w,q.w.trim());
    assert.ok(!q.c.includes('@')&&!q.w.includes('@'));
    assert.ok(!/^(받아쓰기에서|문장 속 표현은)/.test(q.c));
  }
  for(const c of ['생끗','방긋','줄임','이따가 다시 만나자'])assert.ok(!answers.has(c),c);
});
test('every difficulty/category combination produces diverse, valid rounds',()=>{
  const categories=['전체',...new Set(bank.map(q=>q.category))];
  for(const difficulty of ['전체','기초','기본','도전'])for(const category of categories){
    const eligible=bank.filter(q=>(difficulty==='전체'||q.difficulty===difficulty)&&(category==='전체'||q.category===category));
    const n=Math.min(20,eligible.length);
    const maxFamilies=new Set(eligible.map(q=>q.family)).size;
    for(let i=0;i<100;i++){
      const questions=round(eligible,category);
      assert.equal(questions.length,n);
      assert.equal(new Set(questions.map(q=>q.c)).size,n);
      assert.equal(new Set(questions.map(q=>q.family)).size,Math.min(n,maxFamilies));
      assert.ok(questions.every(q=>eligible.includes(q)));
    }
  }
});
