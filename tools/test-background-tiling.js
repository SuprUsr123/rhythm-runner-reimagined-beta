// Compare the memory-saving background renderer with the former double-height
// mirrored texture at several scroll positions. Serve the repo before running.
// node tools/test-background-tiling.js [URL]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async function () {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox', '--js-flags=--jitless'] });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] || 'http://127.0.0.1:8790');
    await page.waitForFunction(() => window.RRDebug);
    const results = await page.evaluate(async () => {
      const results = [], files = ['game_bg_01_001-hd.png', 'game_bg_25_001-hd.png'];
      for (const file of files) {
        const img = new Image();
        await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = 'assets/sprites/tex/' + file; });
        const mirrored = document.createElement('canvas');
        mirrored.width = img.width; mirrored.height = img.height * 2;
        const m = mirrored.getContext('2d');
        m.drawImage(img, 0, 0); m.save(); m.translate(0, img.height * 2); m.scale(1, -1); m.drawImage(img, 0, 0); m.restore();
        const tinted = document.createElement('canvas');
        tinted.width = mirrored.width; tinted.height = mirrored.height;
        const t = tinted.getContext('2d');
        t.drawImage(mirrored, 0, 0); t.globalCompositeOperation = 'multiply'; t.fillStyle = 'rgb(53,73,210)'; t.fillRect(0, 0, tinted.width, tinted.height);
        t.globalCompositeOperation = 'destination-in'; t.drawImage(mirrored, 0, 0);
        for (const phase of [[0, 0], [-10, -204], [23, 490], [120, -1024], [1.25, 738.375], [-5.5, -1430.75]]) {
          const before = document.createElement('canvas'), after = document.createElement('canvas');
          before.width = after.width = 600; before.height = after.height = 500;
          const oldCtx = before.getContext('2d'), newCtx = after.getContext('2d');
          const pattern = oldCtx.createPattern(tinted, 'repeat'), ax = phase[0] % tinted.width, ay = phase[1] % tinted.height;
          oldCtx.save(); oldCtx.translate(ax, ay); oldCtx.fillStyle = pattern; oldCtx.fillRect(-ax, -ay, 600, 500); oldCtx.restore();
          RRDebug.drawMirroredBackground(newCtx, img, 'rgb(53,73,210)', 0, 0, 600, 500, phase[0], phase[1]);
          const a = oldCtx.getImageData(0, 0, 600, 500).data, b = newCtx.getImageData(0, 0, 600, 500).data;
          let different = 0;
          for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) different++;
          results.push({ file, phase, different });
        }
      }
      return results;
    });
    for (const result of results) assert.equal(result.different, 0, JSON.stringify(result));
    console.log('Mirrored backgrounds match the previous renderer at ' + results.length + ' scroll positions.');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
