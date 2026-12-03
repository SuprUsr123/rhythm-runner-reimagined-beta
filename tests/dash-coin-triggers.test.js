const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
global.fflate = require('../assets/js/lib/fflate.js');
for (const name of ['objdefs', 'object-meta', 'children', 'wd-colliders', 'sheets', 'glow', 'skeletons', 'zdefaults']) {
  vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/data/' + name + '.js'), 'utf8'));
}
global.GameSim = require('../assets/js/sim.js');
vm.runInThisContext(fs.readFileSync(require.resolve('../assets/js/level-model.js'), 'utf8'));
const level = LevelModel.importText(fs.readFileSync(require.resolve('../assets/levels/dash.txt'), 'utf8').trim()).level;
const triggers = level.sim().triggers;
const counter = triggers.find(t => t.kind === 'count' && t.p.target === 553);
assert.ok(counter, 'Dash coin counter is imported as a trigger');
assert.equal(counter.p.itemId, 2);
assert.equal(counter.p.count, 5);
assert.equal(counter.p.activate, true);
const pickup = triggers.find(t => t.kind === 'pickup' && t.groups.includes(544));
assert.ok(pickup && pickup.p.spawn && pickup.p.multiTrigger);
assert.equal(pickup.p.itemId, 2);
assert.equal(pickup.p.count, 1);
const move = triggers.find(t => t.kind === 'move' && t.groups.includes(553) && t.p.target === 555);
assert.ok(move && move.p.spawn, 'the counter activates the coin movement');
assert.equal(move.p.dy, 180);
const roundtrip = LevelModel.importText(LevelModel.exportGmd(level, 'Dash')).level.sim().triggers;
const again = roundtrip.find(t => t.kind === 'count' && t.p.target === 553);
assert.deepEqual([again.p.itemId, again.p.count, again.p.activate], [2, 5, true]);
console.log('Dash head-bounce coin triggers import and round-trip correctly.');
