const assert = require('node:assert/strict');
const GameSim = require('../assets/js/sim.js');

function emptyLevel() {
  const level = { solids: [], spikes: [], portals: [], speeds: [], pads: [], orbs: [], coins: [], slopes: [], breakables: [], forceBlocks: [] };
  GameSim.buildGrids(level);
  return level;
}
function spiderAt(worldX) {
  // GameSim sees transposed coordinates during sideways movement.
  const p = GameSim.newPlayer(180, worldX, 'spider');
  GameSim.setMode(p, 'spider', 165);
  p.sideways = true;
  p.flip = true;
  p.dirSign = -1;
  return p;
}
GameSim.setNoclip(false);
const level = emptyLevel();
const p = spiderAt(2268);
const corridor = [p.flyFloor, p.flyCeil];
GameSim.step(p, 0.25, { hold: false, pressed: false }, level);
assert.ok(p.y > 2200, 'sideways step must not clamp world X to the old fly ceiling');
assert.deepEqual([p.flyFloor, p.flyCeil], corridor, 'corridor remains available after returning to normal gameplay');
assert.equal(p.dead, false);

const far = spiderAt(6800);
GameSim.step(far, 0.25, { hold: false, pressed: false }, level);
assert.equal(far.dead, false, 'world X is not mistaken for the height limit');
assert.ok(far.y > 6700);

const teleporter = spiderAt(2268);
teleporter.canJump = true;
GameSim.step(teleporter, 0.25, { hold: true, pressed: true }, level);
assert.ok(teleporter.y > 2200, 'sideways spider teleport must not target the old fly corridor');
assert.equal(teleporter.flip, false, 'spider still changes gravity');
assert.equal(teleporter.dead, false);

const normal = GameSim.newPlayer(180, 400, 'spider');
GameSim.setMode(normal, 'spider', 165);
GameSim.step(normal, 0.25, { hold: false, pressed: false }, level);
assert.ok(normal.y <= normal.flyCeil - normal.half, 'normal spider gameplay still uses the ceiling');
console.log('Sideways spider movement ignores the fly corridor and preserves normal bounds.');
