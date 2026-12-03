// Local JIT-less simulation benchmark. Serve the repo, then run:
// node tools/benchmark-simulation.js [URL]
const { chromium } = require('playwright');
(async function () {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox', '--js-flags=--jitless'] });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] || 'http://127.0.0.1:8790');
    await page.waitForFunction(() => window.RRDebug);
    const index = await page.evaluate(() => RRDebug.levels.findIndex(l => l.name.toLowerCase() === 'dash'));
    await page.evaluate(i => RRDebug.loadLevel(i), index);
    await page.waitForFunction(i => !!RRDebug.levels[i].data && !RRDebug.isLoading(), index);
    const times = [];
    for (let run = 0; run < 8; run++) {
      times.push(await page.evaluate(() => {
        RRDebug.setFrozen(true); RRDebug.setNoclip(true); RRDebug.startPlay(); RRDebug.freezeAt(3700, 220, false);
        const start = performance.now();
        for (let i = 0; i < 400; i++) {
          const player = RRDebug.getPlayer();
          if (player.x > 5800) { player.x = 3700; player.y = 220; player.dead = false; }
          RRDebug.advanceFrame();
        }
        return performance.now() - start;
      }));
    }
    const sorted = times.slice().sort((a, b) => a - b);
    console.log(JSON.stringify({ level: 'Dash', framesPerRun: 400, jitless: true, milliseconds: times, medianMs: (sorted[3] + sorted[4]) / 2 }, null, 2));
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
