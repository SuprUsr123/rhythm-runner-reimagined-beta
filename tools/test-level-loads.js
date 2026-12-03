// Load every bundled level in a JIT-less browser, including rapid asset cleanup.
// node tools/test-level-loads.js [URL]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async function () {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox', '--js-flags=--jitless'] });
  try {
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', msg => { if (msg.type() === 'error' && msg.text().includes('frame error:')) errors.push(msg.text()); });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8790');
    await page.waitForFunction(() => window.RRDebug);
    const names = await page.evaluate(() => RRDebug.levels.map(l => l.name));
    for (let i = 0; i < names.length; i++) {
      await page.evaluate(index => { window.__lastLevel = RRDebug.getLevel(); RRDebug.loadLevel(index); }, i);
      await page.waitForFunction(index => !!RRDebug.levels[index].data && RRDebug.getLevel() !== window.__lastLevel, i, { timeout: 30000 });
      assert.ok(await page.evaluate(() => RRDebug.getLevel().objs.length > 0), names[i] + ' has level objects');
    }
    await page.waitForTimeout(500);
    assert.deepEqual(errors, []);
    console.log('Loaded ' + names.length + ' bundled levels without page or frame errors.');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
