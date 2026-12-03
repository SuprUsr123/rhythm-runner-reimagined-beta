// Diagnostic only: replay player-one GDR inputs in a locally served game.
// Usage: node tools/replay-gdr.js /path/to/Dash.gdr.json [http://127.0.0.1:8787] [offset-in-60hz-frames]
// Requires Playwright and a Chromium installation. It does not modify the level or macro.
const fs = require('fs');
let chromium;
try { chromium = require('playwright').chromium; }
catch (err) { console.error('This diagnostic requires Playwright and Chromium.'); process.exit(1); }
const filename = process.argv[2];
if (!filename) { console.error('Usage: node tools/replay-gdr.js MACRO.json [URL] [FRAME_OFFSET]'); process.exit(1); }
const replay = JSON.parse(fs.readFileSync(filename, 'utf8'));
if (!Array.isArray(replay.inputs) || !(replay.framerate > 0)) throw new Error('Invalid GDR inputs or framerate');
const url = process.argv[3] || 'http://127.0.0.1:8787';
const offset = Number(process.argv[4] || 0);
const inputs = replay.inputs.filter(e => !e['2p'] && e.btn === 1);
const fixes = replay.frameFixes || [];
(async function () {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox', '--js-flags=--jitless'] });
  try {
    const page = await browser.newPage();
    page.on('pageerror', e => console.error('Page error:', e.message));
    await page.goto(url);
    await page.waitForFunction(() => window.RRDebug);
    const index = await page.evaluate(name => RRDebug.levels.findIndex(l => l.name.toLowerCase() === name.toLowerCase()), (replay.level && replay.level.name) || 'Dash');
    if (index < 0) throw new Error('Recorded level is not in the bundled level list');
    await page.evaluate(i => RRDebug.loadLevel(i), index);
    await page.waitForFunction(i => !!RRDebug.levels[i].data, index);
    const result = await page.evaluate(({ events, checkpoints, fps, frameOffset }) => {
      RRDebug.setFrozen(true); RRDebug.setNoclip(false); RRDebug.startPlay(); RRDebug.pressJump(); RRDebug.releaseJump();
      window.__killer = null;
      let next = 0, frame = 0;
      const limit = Math.ceil((checkpoints.length ? checkpoints[checkpoints.length - 1].frame : events[events.length - 1].frame) * 60 / fps) + 60;
      while (frame < limit && RRDebug.getStatus() === 'play') {
        while (next < events.length && Math.round(events[next].frame * 60 / fps) + frameOffset <= frame) {
          if (events[next].down) RRDebug.pressJump(); else RRDebug.releaseJump();
          next++;
        }
        RRDebug.advanceFrame(); frame++;
      }
      const p = RRDebug.getPlayer();
      const recordedFrame = Math.round(frame * fps / 60);
      let checkpoint = null;
      for (let i = 0; i < checkpoints.length; i++) { if (checkpoints[i].frame > recordedFrame) break; checkpoint = checkpoints[i]; }
      return { status: RRDebug.getStatus(), frame60: frame, recordedFrame: recordedFrame,
        player: { x: p.x, y: p.y, mode: p.mode, flip: p.flip }, killer: window.__killer,
        checkpoint: checkpoint, inputsUsed: next };
    }, { events: inputs, checkpoints: fixes, fps: replay.framerate, frameOffset: offset });
    console.log('Inputs are rounded to 60 Hz; sub-frame timings are not reproduced exactly.');
    console.log(JSON.stringify(result, null, 2));
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
