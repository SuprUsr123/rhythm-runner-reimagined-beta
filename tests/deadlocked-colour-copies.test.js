const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
global.fflate = require('../assets/js/lib/fflate.js');
for (const name of ['objdefs', 'object-meta', 'children', 'wd-colliders', 'sheets', 'glow', 'skeletons', 'zdefaults']) {
  vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/data/' + name + '.js'), 'utf8'));
}
global.GameSim = require('../assets/js/sim.js');
vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/level-model.js'), 'utf8'));
const level = LevelModel.importText(fs.readFileSync(require.resolve('../assets/levels/deadlocked.txt'), 'utf8').trim()).level;
for (const id of [17, 35]) {
  assert.equal(level.paletteCopies[id].source, 28, 'wave decoration copies channel 28');
  assert.equal(level.paletteCopies[id].hsv.v, 0.6, 'wave decoration darkens its source');
}
const again = LevelModel.importText(LevelModel.exportLevelString(level)).level;
assert.deepEqual(again.paletteCopies[35], level.paletteCopies[35], 'export preserves the color copy and HSV adjustment');
assert.equal(again.paletteOpacity[32], 0, 'export preserves channel opacity');
assert.equal(again.blendHeader[32], true, 'export preserves channel blending');
console.log('Deadlocked copied colors and channel settings round-trip correctly.');
