// Browser regression for the color copies used by Deadlocked's wave decoration.
// node tools/test-deadlocked-colors.js [URL]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async function () {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox', '--js-flags=--jitless'] });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] || 'http://127.0.0.1:8787');
    await page.waitForFunction(() => window.RRDebug);
    const index = await page.evaluate(() => RRDebug.levels.findIndex(l => l.name.toLowerCase() === 'deadlocked'));
    await page.evaluate(i => RRDebug.loadLevel(i), index);
    await page.waitForFunction(i => !!RRDebug.levels[i].data && !RRDebug.isLoading(), index);
    const result = await page.evaluate(() => {
      RRDebug.setFrozen(true); RRDebug.startPlay();
      const initial = RRDebug.getChannelColor(35);
      RRDebug.getLevel().palette[28] = 'rgb(0,200,100)';
      return { initial, changed: RRDebug.getChannelColor(35), sameCopy: RRDebug.getChannelColor(17) };
    });
    assert.equal(result.initial, 'rgb(88,0,153)');
    assert.equal(result.changed, 'rgb(0,120,60)');
    assert.equal(result.sameCopy, result.changed);
    console.log('Deadlocked copied colors follow their source:', result);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
