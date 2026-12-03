// Integration regression: run against a locally served game and the user's Dash GDR.
// node tools/test-dash-bonks.js /path/to/Dash.gdr.json [http://127.0.0.1:8787]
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
      let next = 0, frame = 0, first = 0, second = 0;
      while (frame < 2000 && RRDebug.getStatus() === 'play' && RRDebug.getPlayer().x < 3650) {
        const steps = [[], [], [], []], start = frame * 4;
        while (next < events.length) {
          const tick = Math.round(events[next].frame * 240 / fps);
          if (tick >= start + 4) break;
          steps[Math.max(0, tick - start)].push(!!events[next++].down);
        }
        RRDebug.advanceFrame(steps);
        first = Math.max(first, RRDebug.groupInfo(151).dy);
        second = Math.max(second, RRDebug.groupInfo(153).dy);
        frame++;
      }
      const before = RRDebug.getItemCount(2), status = RRDebug.getStatus();
      // The recording skips the final head hit. Exercise it in the real level after
      // the collision-enabled replay; this does not claim the coin route was played.
      const p = RRDebug.getPlayer();
      RRDebug.setNoclip(true); p.x = 3674.5; p.y = 195; p.vy = 0;
      for (let i = 0; i < 80; i++) RRDebug.advanceFrame();
      const coinMove = RRDebug.groupInfo(555).dy;
      p.x = 3919; p.y = 213; p.vy = 0; RRDebug.advanceFrame();
      return { status, first, second, before, after: RRDebug.getItemCount(2), coinMove, coins: RRDebug.coinsGot() };
    }, { events, fps: replay.framerate });
    assert.equal(result.status, 'play', 'the macro reaches the end of the head-bounce section');
    assert.ok(result.first > 10 && result.second > 10, 'both blocks visibly bounce');
    assert.equal(result.before, 4);
    assert.equal(result.after, 5);
    assert.ok(Math.abs(result.coinMove - 180) < 0.001, 'fifth hit raises the coin');
    assert.equal(result.coins['3919,33'], true, 'the moved coin can be collected at its new position');
    console.log('Dash head-bounce animation and fifth-hit coin trigger passed:', result);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
