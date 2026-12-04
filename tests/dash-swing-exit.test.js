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
const sim = level.sim();
// Descend onto Dash's steep floor just before the Swing exit. Its launch
// carries the player into the descending ceiling, then through the cube portal.
GameSim.setNoclip(false);
for (const height of [250, 266, 282]) {
  const player = GameSim.newPlayer(6590, height, 'swing');
  player.vy = -4;
  let rodeRamp = false;
  let reachedPortal = false;
  for (let step = 0; step < 150 && !reachedPortal; step++) {
    const result = GameSim.step(player, 0.25, { hold: false, pressed: false }, sim);
    assert.equal(player.dead, false, 'the playable face must guide Swing through the exit');
    rodeRamp = rodeRamp || player.onSlope;
    reachedPortal = (result.portalData || []).some(portal => portal.kind === 'cube');
  }
  assert.ok(rodeRamp && reachedPortal);
}
