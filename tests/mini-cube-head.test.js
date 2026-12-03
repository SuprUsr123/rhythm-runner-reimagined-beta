const assert = require('node:assert/strict');
const GameSim = require('../assets/js/sim.js');
const lv = { solids: [{x0:80,x1:120,y0:120,y1:150}, {x0:80,x1:120,y0:180,y1:210}], spikes:[], portals:[], speeds:[], pads:[], orbs:[], coins:[], slopes:[], breakables:[], forceBlocks:[] };
GameSim.buildGrids(lv);
GameSim.setNoclip(false);
const p = GameSim.newPlayer(100,159,'cube');
GameSim.setMini(p,true);
p.y=159;p.onGround=true;p.canJump=true;
let bumped=false;
for (let i=0;i<30&&!p.dead;i++) {
  GameSim.step(p,0.25,{hold:i===0,pressed:i===0,platformer:true},lv);
  if (p.onCeiling) { bumped=true; break; }
}
assert.equal(bumped,true,'mini cube can bump the underside as in the recorded Dash section');
assert.equal(p.dead,false);
assert.ok(Math.abs(p.y-171)<0.001);
const movingRoof = GameSim.newPlayer(100,176,'cube');
GameSim.setMini(movingRoof,true); movingRoof.flip=true; movingRoof.vy=2; movingRoof.canJump=false;
GameSim.step(movingRoof,0.25,{hold:false,pressed:false,platformer:true},lv);
assert.equal(movingRoof.dead,false,'a moving ceiling can settle a shallow overlap');
assert.equal(movingRoof.onGround,true);
assert.ok(Math.abs(movingRoof.y-171)<0.001);
const side=GameSim.newPlayer(81,195,'cube');GameSim.setMini(side,true);side.canJump=false;
GameSim.step(side,0.25,{hold:false,pressed:false,platformer:true},lv);
assert.equal(side.dead,true,'the inner collision box still detects a deadly side');
console.log('Mini-cube ceiling and side collision passed.');
