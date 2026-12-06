const test=require('node:test');const assert=require('node:assert/strict');const E=require('../games/zombie-rescue/engine.js');
test('practice roads and building footprints',()=>{const m=E.practice();assert.equal(m.nodes.length,121);assert.equal(m.edges.length,220);assert.equal(m.buildings.length,600);assert.equal(E.near(m,500,500)>=0,true);assert.equal(E.near(m,-100,-100),-1)});
test('budget, duplicate placement, refund and phase restrictions',()=>{const m=E.practice(),s=E.make(m,1,()=>.42);assert(E.place(s,'shelter',s.origin));assert(!E.place(s,'guard',s.origin));assert.equal(s.budget,620);assert(E.remove(s,s.origin));assert.equal(s.budget,800);assert(E.place(s,'shelter',s.origin));s.phase='run';assert(!E.remove(s,s.origin));assert(E.pulse(s,s.origin));assert.equal(s.charges,1);for(let i=0;i<1100&&s.phase==='run';i++)E.tick(s,.1);const c=E.count(s);assert.equal(c.c+c.z+c.safe,480);assert.equal(s.phase,'end');assert(!E.place(s,'guard',m.usable[1]))});
test('disconnected or missing road network fails explicitly',()=>{assert.throws(()=>E.graph([],0,0),/도로/);});

test('road graph joins shared node IDs and ignores smaller disconnected roads', () => {
  const road = (nodes, y) => ({
    type: 'way', nodes, tags: {highway: 'residential'},
    geometry: nodes.map(id => ({lat: y, lon: id * .0001}))
  });
  const map = E.graph([
    road([0, 1, 2, 3], 0), road([3, 4, 5, 6, 7], 0),
    road([4, 3], 0), road([20, 21], .001)
  ], 0, 0);
  assert.equal(map.edges.length, 7);
  assert.equal(map.usable.length, 8);
  assert.deepEqual(map.nodes[3].links, [2, 4]);
});

test('contact spreads infection unless a beacon protects the citizen', () => {
  const map = E.practice();
  for (const protectedByBeacon of [false, true]) {
    const state = E.make(map, 1, () => 0);
    state.agents = state.agents.slice(state.initial - 1, state.initial + 1);
    if (protectedByBeacon) assert(E.place(state, 'beacon', state.origin));
    state.phase = 'run';
    E.tick(state, .1);
    assert.equal(E.count(state).z, protectedByBeacon ? 1 : 2);
  }
});

test('citizens traverse multiple short road segments in one tick', () => {
  const map = E.graph([{
    type: 'way', nodes: Array.from({length: 8}, (_, i) => i),
    geometry: Array.from({length: 8}, (_, i) => ({lat: 0, lon: i * .000018})),
    tags: {highway: 'residential'}
  }], 0, 0);
  const state = E.make(map, 1, () => .99);
  const citizen = state.agents[state.initial];
  citizen.n = citizen.next = 0;
  state.phase = 'run';
  E.tick(state, .1);
  assert(Math.abs(E.pos(state, citizen).x - 504) < 1e-8);
});

test('difficulty changes the initial infected count and infected movement speed', () => {
  const map = E.practice();
  const states = [0, 1, 2].map(difficulty => E.make(map, difficulty, () => .5));
  assert.deepEqual(states.map(state => E.count(state).z), [16, 28, 40]);
  const distances = states.map(state => {
    const agent = state.agents[0];
    const start = E.pos(state, agent);
    state.phase = 'run';
    E.tick(state, .1);
    const after = E.pos(state, agent);
    return Math.hypot(after.x - start.x, after.y - start.y);
  });
  assert(distances[0] < distances[1] && distances[1] < distances[2]);
});


test('two treatment drops cannot clear the initial outbreak on any difficulty', () => {
  for (const difficulty of [0, 1, 2]) {
    const state = E.make(E.practice(), difficulty, () => .5);
    state.phase = 'run';
    assert(E.pulse(state, state.origin));
    assert(E.pulse(state, state.origin));
    assert.equal(state.cured, 14);
    assert.equal(E.count(state).z, state.initial - 14);
    assert(!E.pulse(state, state.origin));
  }
});

test('a citizen moves toward a shelter and is counted once on arrival', () => {
  const map = E.practice();
  const state = E.make(map, 1, () => .99);
  const citizen = state.agents[state.initial];
  citizen.n = citizen.next = 60;
  assert(E.place(state, 'shelter', 59));
  state.phase = 'run';
  E.tick(state, .1);
  assert.equal(citizen.next, 59);
  for (let i = 0; i < 25; i++) E.tick(state, .1);
  assert.equal(citizen.kind, 'safe');
  assert.equal(state.rescued, state.units[0].used);
  assert.equal(state.rescued, E.count(state).safe);
});
