'use strict';
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');

const browsers = {
  cube: 'cube3d', futsal: 'high_seed_fc_manager', openmon: 'openmon-expedition',
  gigacity: 'gigacity_lite', farm: 'korean-farm', kk: 'tod_mot_chatgetda_kkwaekkori',
  returnNudge: null, chibi: null
};
const related = {
  cube3d: /^cube-/, high_seed_fc_manager: /^seed-futsal/,
  'openmon-expedition': /^openmon-/, gigacity_lite: /^gigacity-/,
  'korean-farm': /^korean-farm-/, tod_mot_chatgetda_kkwaekkori: /kkwaekkori/,
  high_story_builder: /^story-builder-/, high_corn_maze: /^high-corn-maze/
};
const common = /^(ci-scope|deploy-freshness|main-architecture|storage|accounts|catalog-metadata|game-classification|game-sdk|game-frame-shell|game-launcher|release-smoke|source-owned-integrations)\.test\./;
const spelling = ['마춤뻡 뀌주.html','data/spelling-quiz-expanded.js','tests/swipe-spelling.test.cjs','tests/story-builder-spelling.test.cjs'];

function plan(paths, files, read = file => fs.readFileSync(file, 'utf8')) {
  const all = () => ({full:true, files, audits:Object.keys(browsers)});
  if (!paths?.length) return all();
  const games = new Set(), chosen = new Set();
  for (const path of paths) {
    if (/^(docs\/.*\.md|README\.md)$/i.test(path)) continue;
    if (spelling.includes(path)) {
      chosen.add('tests/swipe-spelling.test.cjs');
      if (path !== spelling[0]) games.add('high_story_builder');
      continue;
    }
    const match = /^games\/([^/]+)\//.exec(path);
    if (match) { games.add(match[1]); continue; }
    if (files.includes(path) && path.startsWith('tests/')) {
      chosen.add(path);
      for (const [game, pattern] of Object.entries(related))
        if (pattern.test(path.slice(6))) games.add(game);
      continue;
    }
    // Shared shell, assets, new tests, toolchain and unclassified inputs.
    return all();
  }
  for (const file of files) if (common.test(file.slice(6))) chosen.add(file);
  const audits = Object.keys(browsers).filter(key => games.has(browsers[key]));
  const sources = new Map();
  for (const game of games) {
    let covered = false;
    for (const file of files) {
      // Routing fixtures name games that they do not exercise.
      if (file === 'tests/ci-scope.test.cjs') continue;
      if (!sources.has(file)) sources.set(file, read(file));
      const src = sources.get(file);
      if (related[game]?.test(file.slice(6)) || src.includes('games/'+game+'/') ||
          ["'", '"', '\x60'].some(q => src.includes(q+game+q))) {
        chosen.add(file);
        covered = true;
      }
    }
    if (!covered && !Object.values(browsers).includes(game)) return all();
  }
  return {full:false, files:files.filter(f => chosen.has(f)), audits};
}

// Compare the synthetic PR merge against its own first parent. No API token,
// full-history checkout or interpolation of contributor-controlled paths.
function changes() {
  if (process.env.GITHUB_EVENT_NAME !== 'pull_request') return null;
  try {
    const git = (...args) => execFileSync('git',args,{encoding:'utf8'});
    const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
    const parents = git('show','-s','--format=%P','HEAD').trim().split(' ');
    if (parents.length !== 2 || parents[0] !== event.pull_request.base.sha ||
        parents[1] !== event.pull_request.head.sha) return null;
    return git('diff','--no-renames','--name-only','-z','HEAD^1','HEAD').split('\0').filter(Boolean);
  } catch { return null; }
}
module.exports = {plan,changes};
