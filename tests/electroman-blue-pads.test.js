const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
global.fflate = require('../assets/js/lib/fflate.js');
for (const name of ['objdefs', 'object-meta', 'children', 'wd-colliders', 'sheets', 'glow', 'skeletons', 'zdefaults']) {
  vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/data/' + name + '.js'), 'utf8'));
}
global.GameSim = require('../assets/js/sim.js');
vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/level-model.js'), 'utf8'));
const level = LevelModel.importText(fs.readFileSync(require.resolve('../assets/levels/electroman_adventures.txt'), 'utf8').trim()).level.sim();
const pad = level.pads.find(p => p.id === 67 && p.x0 > 7970 && p.x0 < 7990);
assert.ok(pad, 'the blue pad in the recorded section exists');
const p = GameSim.newPlayer((pad.x0 + pad.x1) / 2, (pad.y0 + pad.y1) / 2, 'cube');
GameSim.setNoclip(true);
const input = { hold: false, pressed: false, platformer: true };
GameSim.step(p, 0.25, input, level);
assert.equal(p.flip, true, 'the first contact flips gravity');
p.x += 100; p.y = 300; p.vy = 0;
GameSim.step(p, 0.25, input, level);
p.x = (pad.x0 + pad.x1) / 2; p.y = (pad.y0 + pad.y1) / 2; p.vy = 0;
GameSim.step(p, 0.25, input, level);
assert.equal(p.flip, true, 'the same pad cannot flip gravity twice in one attempt');
const fresh = GameSim.newPlayer((pad.x0 + pad.x1) / 2, (pad.y0 + pad.y1) / 2, 'cube');
GameSim.step(fresh, 0.25, input, level);
assert.equal(fresh.flip, true, 'a new attempt can activate the pad');
GameSim.setNoclip(false);
console.log('Electroman Adventures blue pads activate once per attempt.');
// Reproduce a route through the close pair: the second pad is touched again
// after the cube has already left it, without a new activation in Web Dashers.
const route = GameSim.newPlayer(7800, 80, 'cube');
route.flip = true;
GameSim.setNoclip(true);
for (let i = 0; i < 160 * 4 && route.x < 8500; i++) {
  GameSim.step(route, 0.25, { hold: false, pressed: false }, level);
}
assert.ok(route.x > 8300, 'the player proceeds past the blue-pad section');
assert.ok(route.y < 400, 'a repeated blue-pad collision does not send the cube out of the level');
GameSim.setNoclip(false);
