// Test progress, cancellation, error handling and switching with delayed requests.
// node tools/test-asset-loading-dialog.js [URL]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://127.0.0.1:8790';
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
(async function () {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox', '--js-flags=--jitless'] });
  try {
    const page = await browser.newPage({ viewport: { width: 600, height: 800 } });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.route('**/assets/sprites/**/*.png*', async route => { await delay(300); await route.continue().catch(() => {}); });
    await page.goto(url); await page.waitForFunction(() => window.RRDebug);
    await page.evaluate(() => {
      window.__progress = [];
      const bar = document.getElementById('asset-progress');
      new MutationObserver(() => window.__progress.push(Number(bar.getAttribute('aria-valuenow')))).observe(bar, { attributes: true, attributeFilter: ['aria-valuenow'] });
    });
    await page.locator('#level-list button[data-idx="0"]').click();
    await page.locator('#asset-loader').waitFor({ state: 'visible' });
    assert.match(await page.locator('#asset-loader-title').textContent(), /DOWNLOADING ASSETS \(\d+%\/100%\)/);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'asset-cancel');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'asset-cancel');
    await page.waitForFunction(() => !RRDebug.isLoading(), null, { timeout: 30000 });
    const progress = await page.evaluate(() => window.__progress);
    assert.ok(progress.includes(100), 'the progress reaches 100%');
    assert.ok(progress.every((v, i) => i === 0 || v >= progress[i - 1]), 'the progress never decreases');
    assert.equal(await page.evaluate(() => RRDebug.getLevelIndex()), 0);
    assert.equal(await page.locator('#asset-loader').isHidden(), true);

    // Starting another selection and cancelling must abort it and leave the prior level selected.
    await page.evaluate(() => RRDebug.loadLevel(21));
    await page.locator('#asset-loader').waitFor({ state: 'visible' });
    await page.waitForFunction(() => RRDebug.assetState().atlases.length > 0, null, { timeout: 15000 });
    await page.locator('#asset-cancel').click();
    assert.equal(await page.evaluate(() => RRDebug.isLoading()), false);
    assert.equal(await page.locator('#asset-loader').isHidden(), true);
    assert.equal(await page.locator('#view-levels').isVisible(), true);
    assert.equal(await page.evaluate(() => RRDebug.getLevelIndex()), 0);
    await delay(600);
    assert.equal(await page.evaluate(() => RRDebug.getLevelIndex()), 0, 'late requests cannot select a cancelled level');
    assert.deepEqual(await page.evaluate(() => RRDebug.assetState().atlases), []);

    // A newer selection wins even when the first is still downloading.
    await page.evaluate(() => { RRDebug.loadLevel(21); RRDebug.loadLevel(12); });
    await page.waitForFunction(() => !RRDebug.isLoading(), null, { timeout: 30000 });
    assert.equal(await page.evaluate(() => RRDebug.getLevelIndex()), 12);
    assert.deepEqual(errors, []);
    await page.close();

    // Editor test-play uses the same dialog and cancellation keeps the editable level.
    const editor = await browser.newPage();
    await editor.route('**/assets/sprites/**/*.png*', async route => { await delay(600); await route.continue().catch(() => {}); });
    await editor.goto(url); await editor.waitForFunction(() => window.RRDebug);
    await editor.evaluate(() => {
      RRDebug.setLevel(LevelModel.importText('kA2,0;1,15,2,100,3,100;').level);
      RRDebug.setTab('edit'); window.__editableLevel = RRDebug.getLevel();
    });
    await editor.locator('#btn-test').click();
    await editor.locator('#asset-loader').waitFor({ state: 'visible' });
    await editor.locator('#asset-cancel').click();
    assert.equal(await editor.locator('#view-edit').isVisible(), true);
    assert.equal(await editor.evaluate(() => RRDebug.getLevel() === window.__editableLevel), true);
    await editor.locator('#btn-test').click();
    await editor.waitForFunction(() => !RRDebug.isLoading(), null, { timeout: 30000 });
    assert.equal(await editor.locator('#view-play').isVisible(), true);
    assert.equal(await editor.evaluate(() => RRDebug.getLevel() === window.__editableLevel), true);
    await editor.close();

    // Cancelling while the level file itself is pending must not begin asset loading later.
    const fetching = await browser.newPage();
    await fetching.route('**/assets/levels/dash.txt', async route => { await delay(1200); await route.continue().catch(() => {}); });
    await fetching.goto(url); await fetching.waitForFunction(() => window.RRDebug);
    await fetching.evaluate(() => RRDebug.loadLevel(21));
    await fetching.locator('#asset-loader').waitFor({ state: 'visible' });
    await fetching.keyboard.press('Escape');
    await delay(1400);
    assert.equal(await fetching.evaluate(() => RRDebug.isLoading()), false);
    assert.equal(await fetching.locator('#view-levels').isVisible(), true);
    assert.equal(await fetching.evaluate(() => RRDebug.levels[21].data), null);
    assert.deepEqual(await fetching.evaluate(() => RRDebug.assetState().atlases), []);
    await fetching.close();

    const failed = await browser.newPage();
    await failed.route('**/assets/sprites/gd-sd/packed-00.png*', route => route.abort());
    await failed.goto(url); await failed.waitForFunction(() => window.RRDebug);
    await failed.evaluate(() => RRDebug.loadLevel(21));
    await failed.waitForFunction(() => !RRDebug.isLoading(), null, { timeout: 30000 });
    assert.equal(await failed.evaluate(() => RRDebug.getLevelIndex()), 21);
    assert.match(await failed.locator('#msg').textContent(), /could not be downloaded/);
    await failed.close();
    console.log('Asset dialog progress, cancellation, switching and failed downloads passed.');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
