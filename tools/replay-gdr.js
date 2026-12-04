// Diagnostic only: replay player-one GDR inputs in a locally served game.
// Usage: node tools/replay-gdr.js /path/to/Dash.gdr.json [http://127.0.0.1:8787] [offset-in-240hz-ticks] [button-from-recorded-frame]
// Requires Playwright and a Chromium installation. It does not modify the level or macro.
const fs = require('fs');
let chromium;
try { chromium = require('playwright').chromium; }
catch (err) { console.error('This diagnostic requires Playwright and Chromium.'); process.exit(1); }
const filename = process.argv[2];
if (!filename) { console.error('Usage: node tools/replay-gdr.js MACRO.json [URL] [TICK_OFFSET]'); process.exit(1); }
const replay = JSON.parse(fs.readFileSync(filename, 'utf8'));
if (!Array.isArray(replay.inputs) || !(replay.framerate > 0)) throw new Error('Invalid GDR inputs or framerate');
const url = process.argv[3] || 'http://127.0.0.1:8787';
const offset = Number(process.argv[4] || 0);
// Switch to the shipped mouse handlers at a chosen checkpoint, on 60 Hz UI frames.
const buttonFrom = process.argv[5] === undefined ? null : Number(process.argv[5]);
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
    await page.waitForFunction(i => !!RRDebug.levels[i].data && !RRDebug.isLoading(), index);
    const result = await page.evaluate(({ events, checkpoints, fps, frameOffset, buttonFrom }) => {
      RRDebug.setFrozen(true); RRDebug.setNoclip(false); RRDebug.startPlay(); RRDebug.pressJump(); RRDebug.releaseJump();
      window.__killer = null;
      let next = 0, frame = 0, stopTick = 0, trace = [];
      const limit = Math.ceil((checkpoints.length ? checkpoints[checkpoints.length - 1].frame : events[events.length - 1].frame) * 60 / fps) + 60;
      while (frame < limit && RRDebug.getStatus() === 'play') {
        const steps = [[], [], [], []];
        const startTick = frame * 4;
        while (next < events.length) {
          const tick = Math.round(events[next].frame * 240 / fps) + frameOffset;
          if (tick >= startTick + 4) break;
          steps[Math.max(0, tick - startTick)].push(!!events[next].down);
          next++;
        }
        const useButton = buttonFrom !== null && startTick * fps / 240 >= buttonFrom;
        if (useButton) {
          const button = document.getElementById('hold');
          for (const edges of steps) for (const down of edges) {
            button.dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', { bubbles: true, button: 0 }));
          }
        }
        const executed = useButton ? RRDebug.advanceFrame() : RRDebug.advanceFrame(steps);
        stopTick = frame * 4 + Math.max(0, (executed || 1) - 1);
        frame++;
        if (steps.some(function (edges) { return edges.indexOf(true) >= 0; })) {
          const q = RRDebug.getPlayer();
          trace.push({ frame60: frame, x: q.x, y: q.y, mode: q.mode, flip: q.flip, onGround: q.onGround, canJump: q.canJump, vy: q.vy });
        }
      }
      const p = RRDebug.getPlayer();
      const recordedFrame = Math.round(stopTick * fps / 240);
      let checkpoint = null;
      for (let i = 0; i < checkpoints.length; i++) { if (checkpoints[i].frame > recordedFrame) break; checkpoint = checkpoints[i]; }
      return { status: RRDebug.getStatus(), frame60: frame, recordedFrame: recordedFrame,
        player: { x: p.x, y: p.y, mode: p.mode, flip: p.flip }, killer: window.__killer,
        checkpoint: checkpoint, inputsUsed: next, recentPresses: trace.slice(-8) };
    }, { events: inputs, checkpoints: fixes, fps: replay.framerate, frameOffset: offset, buttonFrom: buttonFrom });
    if (buttonFrom !== null) console.log('Jump button input begins at recorded frame', buttonFrom);
    else console.log('Input edges are replayed on 240 Hz physics substeps; channel direction triggers also run at substeps; other triggers and camera updates remain at 60 Hz.');
    console.log(JSON.stringify(result, null, 2));
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
