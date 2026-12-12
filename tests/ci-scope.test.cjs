'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {plan} = require('../scripts/ci-scope.cjs');
const runner = fs.readFileSync('scripts/run-ci-tests.cjs','utf8');
const files = JSON.parse(runner.split('const TEST_FILES = ')[1].split(';')[0]);
const workflow = fs.readFileSync('.github/workflows/architecture-tests.yml','utf8');

test('common checks and shared spelling consumers', () => {
  const docs = plan(['docs/improvement-logs/swipe_spelling.md'], files);
  assert.ok(docs.files.includes('tests/main-architecture.test.cjs'));
  assert.deepEqual(docs.audits, []);
  const scope = plan(['data/spelling-quiz-expanded.js','마춤뻡 뀌주.html'], files);
  assert.ok(scope.files.includes('tests/story-builder-spelling.test.cjs'));
  assert.ok(scope.files.includes('tests/swipe-spelling.test.cjs'));
  assert.deepEqual(scope.audits, []);
  assert.ok(!scope.files.includes('tests/seed-futsal.test.cjs'));
});
test('browser checks follow game folders and combine for mixed PRs', () => {
  const games = ['korean-farm','cube3d','high_seed_fc_manager','openmon-expedition','gigacity_lite','tod_mot_chatgetda_kkwaekkori'];
  const scope = plan(games.map(g=>'games/'+g+'/index.html'), files);
  assert.deepEqual(scope.audits.sort(),['cube','farm','futsal','gigacity','kk','openmon']);
  assert.ok(scope.files.includes('tests/seed-futsal.test.cjs'));
  assert.deepEqual(plan(['games/korean-farm/index.html'],files).audits,['farm']);
  assert.ok(plan(['games/high_story_builder/game.js'],files).files.includes('tests/story-builder-spelling.test.cjs'));
});
test('unknown changes, missing diff and shared runtime take the full path', () => {
  for (const paths of [null,[],['games/unknown-fixture/code.js'],['main-bootstrap.js'],['tests/new.test.cjs'],['games/cube3d/app.js','worker/index.mjs']]) {
    const scope=plan(paths,files);
    assert.ok(scope.full);
    assert.equal(scope.files.length,files.length);
    assert.equal(scope.audits.length,8);
  }
  assert.doesNotMatch(workflow,/^  schedule:/m);
  assert.match(workflow,/workflow_dispatch:/);
  for(const key of plan(null,files).audits) assert.ok(workflow.includes('steps.scope.outputs.'+key+' =='));
});