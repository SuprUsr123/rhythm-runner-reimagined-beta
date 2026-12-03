// Replay the user's Dash GDR with collisions enabled against a locally served game.
// node tools/test-dash-moving-platforms.js /path/to/Dash.gdr.json [URL]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const replay = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const events = replay.inputs.filter(e => !e['2p'] && e.btn === 1);
(async function () {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox', '--js-flags=--jitless'] });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[3] || 'http://127.0.0.1:8787');
    await page.waitForFunction(() => window.RRDebug);
    const index = await page.evaluate(() => RRDebug.levels.findIndex(l => l.name.toLowerCase() === 'dash'));
    await page.evaluate(i => RRDebug.loadLevel(i), index);
    await page.waitForFunction(i => !!RRDebug.levels[i].data && !RRDebug.isLoading(), index);
    const result = await page.evaluate(({ events, fps }) => {
      RRDebug.setFrozen(true); RRDebug.setNoclip(false); RRDebug.startPlay(); RRDebug.pressJump(); RRDebug.releaseJump();
      let next = 0, frame = 0, jumped = false, landed = false;
      while (frame < 1500 && RRDebug.getStatus() === 'play' && RRDebug.getPlayer().x < 4150) {
        const steps = [[], [], [], []], start = frame * 4;
        while (next < events.length) {
          const tick = Math.round(events[next].frame * 240 / fps);
          if (tick >= start + 4) break;
          steps[Math.max(0, tick - start)].push(!!events[next++].down);
        }
        RRDebug.advanceFrame(steps);
        const p = RRDebug.getPlayer();
        if (p.x > 4030 && p.x < 4040 && p.vy < -4) jumped = true;
        if (jumped && p.x > 4055 && p.x < 4100 && p.onGround) landed = true;
        frame++;
      }
      return { status: RRDebug.getStatus(), x: RRDebug.getPlayer().x, jumped, landed };
    }, { events, fps: replay.framerate });
    assert.equal(result.status, 'play');
    assert.ok(result.jumped, 'the cube jumps from the second moving platform');
    assert.ok(result.landed, 'the cube reattaches to the next platform');
    assert.ok(result.x >= 4150);
    console.log('Dash moving-platform replay passed:', result);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
