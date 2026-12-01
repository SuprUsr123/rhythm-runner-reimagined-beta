const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
global.fflate = require('../assets/js/lib/fflate.js');
for (const file of ['objdefs', 'object-meta', 'children', 'wd-colliders', 'sheets', 'glow', 'skeletons', 'zdefaults']) {
  vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/data/' + file + '.js'), 'utf8'), { filename: file });
}
global.GameSim = require('../assets/js/sim.js');
vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/level-model.js'), 'utf8'), { filename: 'level-model.js' });
const level = LevelModel.importText(fs.readFileSync('assets/levels/fingerdash.txt', 'utf8'), { convertDeco: false }).level;
const pulses = level.sim().triggers.filter(t => t.kind === 'pulse' && Math.abs(t.x - 5815) < 20 && t.p.targetChannel === 77);
assert.equal(pulses.length, 1);
assert.deepEqual(pulses[0].p.hsv, { h: 0, s: 0, v: 0.2, sAdd: false, vAdd: false });
console.log('Fingerdash grayscale transition HSV pulse imported correctly.');
