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
