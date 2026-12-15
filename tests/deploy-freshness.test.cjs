const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync,execFileSync} = require('node:child_process');
const yaml = fs.readFileSync(path.join(__dirname,'../.github/workflows/deploy-cloudflare.yml'),'utf8');
const guard = yaml.split('      - name: Reject superseded deployment\n')[1].split('\n      - name:')[0].split('        run: |\n')[1].split('\n').map(line=>line.slice(10)).join('\n');
test('publication guard precedes every Cloudflare operation',()=>{
  assert.ok(yaml.indexOf('Reject superseded deployment') < yaml.indexOf('npx wrangler whoami'));
  assert.ok(yaml.indexOf('Reject superseded deployment') < yaml.indexOf('npx wrangler deploy'));
});
test('publication guard permits latest and docs-only, rejects stale, reverted and non-main',()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'kc-publish-'));
  try {
    const origin=path.join(tmp,'origin'), checkout=path.join(tmp,'checkout');
    const git=(cwd,...args)=>execFileSync('git',args,{cwd,stdio:'pipe'}).toString().trim();
    fs.mkdirSync(origin);git(origin,'init','-b','main');git(origin,'config','user.name','Test');git(origin,'config','user.email','test@example.test');
    const commit=(file,content)=>{fs.writeFileSync(path.join(origin,file),content);git(origin,'add',file);git(origin,'commit','-m',file);};
    commit('index.html','old');git(tmp,'clone','--depth=1','file://'+origin,checkout);
    const run=(ref='refs/heads/main')=>spawnSync('bash',['-c',guard],{cwd:checkout,env:{...process.env,GITHUB_REF:ref},encoding:'utf8'});
    assert.equal(run().status,0);
    assert.notEqual(run('refs/heads/example').status,0);
    commit('notes.md','docs');assert.equal(run().status,0);
    commit('index.html','new');assert.notEqual(run().status,0);
    commit('index.html','old');assert.notEqual(run().status,0);
  } finally {fs.rmSync(tmp,{recursive:true,force:true});}
});

test('revernus publication is opt-in and migration approval stays separate',()=>{
  const deploy=yaml.split('\n  deploy:\n')[1];
  assert.ok(deploy, 'missing deployment job');
  assert.ok(deploy.includes("if: ${{ github.ref == 'refs/heads/main' && (github.event_name == 'workflow_dispatch' || vars.KIDSCADE_REVERNUS_AUTO_DEPLOY == '1') }}"));
  assert.match(yaml,/apply_d1_migrations:[\s\S]*?default: false/);
  const migrationStep=deploy.split('      - name: Apply D1 migrations\n')[1].split('\n      - name:')[0];
  assert.ok(migrationStep.includes("if: ${{ github.event_name == 'workflow_dispatch' && inputs.apply_d1_migrations == true }}"));
  const farm=fs.readFileSync(path.join(__dirname,'../.github/workflows/farm-live-smoke.yml'),'utf8');
  assert.ok(farm.includes("github.event.workflow_run.conclusion == 'success' && (github.event.workflow_run.event == 'workflow_dispatch' || vars.KIDSCADE_REVERNUS_AUTO_DEPLOY == '1')"));
});

test('anonymous account readiness smoke checks the target, configuration and origin isolation',async()=>{
  const {checkAccountReadiness}=await import('../scripts/live-account-readiness-smoke.mjs');
  const origin='https://kidscade.revernus.workers.dev';
  const clientId='12345-test.apps.googleusercontent.com';
  const response=(status,body,cache='no-store')=>({status,json:async()=>body,headers:{get:()=>cache}});
  const fixtures=()=>[
    response(401,{error:'not_authenticated'}),
    response(403,{ok:false}),
    response(200,{client_id:clientId,nonce:'a'.repeat(64)})
  ];
  const run=async(replies,target=origin)=>{
    const requests=[];
    await checkAccountReadiness({origin:target,clientId,request:async(url,opts)=>{
      requests.push({url,opts});
      return replies.shift();
    }});
    return requests;
  };
  const requests=await run(fixtures());
  assert.equal(requests.length,3);
  assert.equal(requests[0].url,origin+'/api/account/me');
  assert.equal(requests[1].opts.headers.origin,'https://example.invalid');
  assert.equal(requests[2].opts.headers.origin,origin);
  assert.ok(requests.every(({opts})=>opts.redirect==='error'&&!opts.headers?.cookie));
  await assert.rejects(run(fixtures(),'https://kidscade.binyoun.workers.dev'),/Unexpected account smoke target/);
  const missing=fixtures();missing[0]=response(503,{error:'account_secret_not_configured'});
  await assert.rejects(run(missing),/Anonymous account configuration/);
  const crossOrigin=fixtures();crossOrigin[1]=response(200,{});
  await assert.rejects(run(crossOrigin),/Google origin isolation/);
  const wrongId=fixtures();wrongId[2]=response(200,{client_id:'other',nonce:'a'.repeat(64)});
  await assert.rejects(run(wrongId),/Google challenge contract/);
  const cacheable=fixtures();cacheable[2]=response(200,{client_id:clientId,nonce:'a'.repeat(64)},'public');
  await assert.rejects(run(cacheable),/Google challenge contract/);
});
