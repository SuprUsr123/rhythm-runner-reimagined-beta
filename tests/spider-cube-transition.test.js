const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

global.fflate = require('../assets/js/lib/fflate.js');
for (const name of ['objdefs', 'object-meta', 'children', 'wd-colliders', 'sheets', 'glow', 'skeletons', 'zdefaults']) {
  vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/data/' + name + '.js'), 'utf8'));
}
global.GameSim = require('../assets/js/sim.js');
vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/level-model.js'), 'utf8'));

const level = LevelModel.importText(fs.readFileSync(require.resolve('../assets/levels/dash.txt'), 'utf8').trim()).level.sim();
const portal = level.portals.find(p => p.kind === 'cube' && p.cx === 1545);
assert.ok(portal, 'Dash retains the cube portal after its first spider section');

// Reproduce the mode change with airborne spider state at the real portal.
const p = GameSim.newPlayer(portal.cx - 5, portal.cy, 'spider');
p.flip = true;
p.vy = 7;
p.onGround = true;
p.canJump = true;
GameSim.setMode(p, 'cube', portal.cy);
assert.equal(p.vy, 0, 'exiting spider clears vertical momentum');
assert.equal(p.onGround, false, 'the new cube must establish ground contact again');
assert.equal(p.canJump, false, 'the spider cannot carry a stale jump into cube mode');
assert.equal(p.flip, true, 'the mode portal does not change gravity');
assert.equal(p.flyFloor, null, 'spider corridor is removed');

// The actual portal can be crossed from its platform with collisions enabled.
const runner = GameSim.newPlayer(1490, 135, 'spider');
runner.onGround = true;
runner.canJump = true;
GameSim.setNoclip(false);
let enteredCube = false;
for (let i = 0; i < 1200 && runner.x < 1720 && !runner.dead; i++) {
  const jump = runner.x >= 1550 && runner.x < 1552;
  const result = GameSim.step(runner, 0.25, { hold: jump, pressed: jump }, level);
  const portals = Array.isArray(result.portal) ? result.portal : [result.portal];
  if (portals.includes('cube')) { GameSim.setMode(runner, 'cube', portal.cy); enteredCube = true; }
}
assert.ok(enteredCube, 'the player reaches the real cube portal');
assert.ok(!runner.dead && runner.x >= 1720, 'a correctly timed run can cross the section without no-clip');
console.log('Dash spider-to-cube transition and Web Dashers exit state passed.');
