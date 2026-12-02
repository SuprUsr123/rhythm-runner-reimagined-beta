const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

global.fflate = require('../assets/js/lib/fflate.js');
for (const file of ['objdefs', 'object-meta', 'children', 'wd-colliders', 'sheets', 'glow', 'skeletons', 'zdefaults']) {
  vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/data/' + file + '.js'), 'utf8'), { filename: file });
}
global.GameSim = require('../assets/js/sim.js');
vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/level-model.js'), 'utf8'), { filename: 'level-model.js' });

const source = 'kA2,0;1,13,2,100,3,30,111,1,112,1,113,5,114,0.75;1,1,2,2000,3,15;';
const model = LevelModel.importText(source, { convertDeco: false }).level;
const portal = model.sim().portals[0];
assert.equal(portal.freeMode, true);
assert.deepEqual(portal.cameraSettings, { easing: 5, padding: 0.75 });
const roundTrip = LevelModel.importText(LevelModel.exportLevelString(model), { convertDeco: false }).level.sim().portals[0];
assert.equal(roundTrip.freeMode, true);
assert.deepEqual(roundTrip.cameraSettings, portal.cameraSettings);
const player = GameSim.newPlayer(100, 30, 'cube');
const result = GameSim.step(player, 0.25, { hold: false, pressed: false }, model.sim());
assert.equal(result.portal, 'ship');
assert.equal(result.portalData[0].freeMode, true);
assert.deepEqual(result.portalData[0].cameraSettings, portal.cameraSettings);
console.log('Free-camera portal settings survive import, export, and collision.');
