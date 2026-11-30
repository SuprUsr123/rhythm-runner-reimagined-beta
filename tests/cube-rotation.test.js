const assert = require('node:assert/strict');
const sim = require('../assets/js/sim.js');

for (const mini of [false, true]) {
  for (const gravity of [0.5, 1, 2]) {
    for (const flipped of [false, true]) {
      const level = { solids: [], spikes: [], portals: [], speeds: [], pads: [], orbs: [], coins: [], slopes: [], breakables: [], forceBlocks: [], checkpoints: [] };
      sim.buildGrids(level);
      const player = sim.newPlayer(100, 500, 'cube');
      sim.setMini(player, mini);
      player.gravityScale = gravity;
      player.flip = flipped;
      player.canJump = true;
      player.onGround = true;
      sim.step(player, 0.25, { hold: true, pressed: true }, level);
      const duration = (mini ? 1 / 3 : 0.39 / 0.9) / gravity;
      assert.equal(player.rotDuration, duration);
      assert.ok(Math.abs(player.rot - Math.PI * (flipped ? -1 : 1) * (0.25 / 60) / duration) < 1e-10);
    }
  }
}
console.log('Cube rotation timing passed for normal/mini size, three gravity strengths, and both gravity directions.');
