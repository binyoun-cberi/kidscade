const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {composeLobby} = require('../scripts/compose-lobby-build.cjs');
const base = fs.readFileSync('index_base.html', 'utf8');

test('lobby composition preserves one build tag and one icon pair', async () => {
  for (const meta of ['', '<meta name="kidscade-build" content="test">']) {
    const html = await composeLobby({
      bootstrapSource: fs.readFileSync('main-bootstrap.js', 'utf8'),
      baseHtml: base.replace('</head>', meta + '</head>'),
      buildId: 'test',
      catalog: { games: [{id:'demo', title:'Demo', href:'games/demo/index.html'}] }
    });
    for (const pattern of [/<meta\s+name="kidscade-build"/g, /<link rel="icon"/g, /<link rel="apple-touch-icon"/g]) {
      assert.equal(html.match(pattern)?.length, 1);
    }
  }
});

test('filter fallback updates count even before the filter module loads', () => {
  const fn = base.match(/function applyFilters\(\) \{[\s\S]*?\n *\}(?=\s*function setAgeGroup)/)[0];
  const label = {};
  const context = {
    window: {}, document: {getElementById: id => id === 'visible-game-count' ? label : null},
    gameCards: [], searchKeyword: '', currentAgeGroup: 'low', ageNames: { low: '저학년' },
    emptyMessage: {classList: {remove() {}}}, renderDashboards() {}
  };
  vm.runInNewContext(fn + '\napplyFilters()', context);
  assert.equal(label.textContent, '저학년 게임 0/0개 표시');
  context.document.getElementById = () => null;
  vm.runInNewContext('applyFilters()', context);
});

test('stage and header use one responsive height and home controls retain touch sizes', () => {
  const css = fs.readFileSync('main-shell.css', 'utf8');
  const touch = css.match(/--kc-touch:(\d+px);/)[1];
  const home = fs.readFileSync('home-v2.css', 'utf8').replaceAll('var(--kc-touch,44px)', touch);
  const sdk = fs.readFileSync('kidscade-game-sdk.js', 'utf8');
  assert.match(css, /flex:0 0 var\(--kc-modal-header-h\)/);
  assert.match(css, /inset:var\(--kc-modal-header-h\) 0 0/);
  assert.doesNotMatch(css, /\.kc-game-stage\s*\{[^}]*inset:\s*\d+px/);
  assert.match(css, /@media\s*\(max-width:780px\)\s*\{\s*#game-modal\s*\{--kc-modal-header-h:50px/);
  for (const selector of ['.kc-home-back', '.kc-home-play,.kc-home-fav']) {
    const rules = home.split(selector + ' {').slice(1).map(s => s.split('}')[0]);
    const heights = rules.flatMap(s => [...s.matchAll(/min-height:\s*(\d+)px/g)]);
    assert.ok(heights.length && heights.every(m => Number(m[1]) >= 44));
  }
  assert.match(sdk, /\.kcgs-open\{[^}]*height:44px/);
  assert.doesNotMatch(home, /font-size:\s*0?\.(?:[0-6]\d*|7[0-4])rem/);
});

test('retired pet styles stay out of the lobby while missions and game covers remain', () => {
  const css = fs.readFileSync('main-shell.css', 'utf8');
  assert.doesNotMatch(css, /#pet-modal|\.sook-pet-|\.pet-talk-panel/);
  assert.match(css, /\.sook-mission-card\.done/);
  assert.match(css, /\.kc-game-stage-cover-wrap\s*\{[^}]*aspect-ratio:16\/10/);
  assert.match(css, /\.kc-game-stage-cover-wrap\s*\{[^}]*aspect-ratio:16\/9/);
  assert.match(css, /\.kc-game-stage-card\s*\{[^}]*margin-block:auto/);
  assert.match(css, /body\.dark-mode\s*\{[^}]*--kc-action-text:/);
});

test('catalog is the sole source of lobby cards, in catalog order', async () => {
  assert.doesNotMatch(base, /<a\b[^>]*class="game-card/);
  const catalog = JSON.parse(fs.readFileSync('data/games.json','utf8'));
  const html = await composeLobby({bootstrapSource: fs.readFileSync('main-bootstrap.js','utf8'),
    baseHtml: base, buildId:'catalog-check', catalog});
  const ids = [...html.matchAll(/<a\b[^>]*class="game-card[^"]*"[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(ids, catalog.games.map(g=>g.id));
  assert.equal(html.match(/id="empty-message"/g)?.length, 1);
  assert.ok(!html.includes('KC_CATALOG_CARDS'));
});
