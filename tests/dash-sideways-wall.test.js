const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
global.fflate = require('../assets/js/lib/fflate.js');
for (const name of ['objdefs', 'object-meta', 'children', 'wd-colliders', 'sheets', 'glow', 'skeletons', 'zdefaults']) {
  vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/data/' + name + '.js'), 'utf8'));
}
global.GameSim = require('../assets/js/sim.js');
vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/level-model.js'), 'utf8'));
function near(actual, expected) { assert.ok(Math.abs(actual - expected) < 0.002, `${actual} != ${expected}`); }
const level = LevelModel.importText(fs.readFileSync(require.resolve('../assets/levels/dash.txt'), 'utf8').trim()).level;
const sim = level.sim();
const wall = sim.solids.filter(s => Math.abs(s.x0 - 2280) < 0.002 && s.y0 >= 149 && s.y1 <= 241).sort((a, b) => a.y0 - b.y0);
assert.equal(wall.length, 3, 'the three hidden wall blocks must rotate their hitboxes');
wall.forEach(s => { near(s.x1 - s.x0, 14.001); near(s.y1 - s.y0, 30); });
const sideways = LevelModel.transposeSim(sim);
const p = GameSim.newPlayer(215, 2266, 'spider');
GameSim.setMode(p, 'spider', 165);
p.sideways = true; p.flip = true; p.dirSign = -1; p.vy = p.speed;
GameSim.setNoclip(false);
for (let i = 0; i < 32; i++) {
  GameSim.step(p, 0.25, { hold: false, pressed: false }, sideways);
  assert.equal(p.dead, false, 'spider must remain alive while moving along the wall');
  near(p.y, 2264.9995);
  assert.equal(p.onGround, true, 'wall contact must remain latched');
}
assert.ok(p.x < 200, 'spider travels downward along the wall');

// A deeply embedded player is not rescued by the shallow-contact landing allowance.
const embedded = GameSim.newPlayer(200, 2283, 'spider');
GameSim.setMode(embedded, 'spider', 165);
embedded.sideways = true; embedded.flip = true; embedded.dirSign = -1; embedded.vy = 1;
GameSim.step(embedded, 0.25, { hold: false, pressed: false }, sideways);
assert.equal(embedded.dead, true);
console.log('Dash rotated wall imports correctly and supports sideways spider movement.');
