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
