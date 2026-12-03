// Exercise startup, level switching, failure fallback and the no-graphics tier.
// node tools/test-on-demand-assets.js [URL]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://127.0.0.1:8790';
const legacy = '/assets/sprites/GJ_GameSheet.png';
(async function () {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox', '--js-flags=--jitless'] });
  try {
    let page = await browser.newPage(), requests = [], errors = [];
    page.on('request', r => requests.push(new URL(r.url()).pathname));
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url); await page.waitForFunction(() => window.RRDebug);
    await page.waitForTimeout(500);
    assert.equal(requests.filter(p => p.includes('/assets/sprites/')).length, 0, 'the level menu does not load sprites');
    await page.evaluate(() => RRDebug.loadLevel(21));
    await page.waitForFunction(() => RRDebug.levels[21].data && !RRDebug.isLoading() && RRDebug.assetState().atlases.length > 0);
    await page.waitForTimeout(800);
    let before = await page.evaluate(() => RRDebug.assetState());
    assert.ok(before.atlases.some(p => p.includes('FireSheet')), 'Dash requests its needed art');
    assert.ok(!requests.includes(legacy), 'pending primary art does not download the legacy fallback');
    await page.evaluate(() => RRDebug.loadLevel(0));
    await page.waitForFunction(() => RRDebug.levels[0].data && !RRDebug.isLoading() && RRDebug.getLevel().objs.length > 0 && RRDebug.assetState().atlases.length > 0);
    await page.waitForTimeout(700);
    let after = await page.evaluate(() => RRDebug.assetState());
    assert.ok(!after.atlases.some(p => p.includes('FireSheet')), 'switching levels releases Dash-only atlases');
    assert.deepEqual(errors, []);
    await page.close();

    // Art for an upcoming object is prepared before the object enters the view.
    page = await browser.newPage(); requests = []; errors = [];
    page.on('request', r => requests.push(new URL(r.url()).pathname));
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url); await page.waitForFunction(() => window.RRDebug);
    await page.evaluate(() => {
      RRDebug.setLevel(LevelModel.importText('kA2,0;1,15,2,900,3,100;').level);
      RRDebug.setTab('play'); RRDebug.setFrozen(true);
      RRDebug.pressJump(); RRDebug.advanceFrame();
    });
    await page.waitForFunction(() => RRDebug.assetState().atlases.some(p => p.indexOf('packed-00.png') >= 0));
    const lookahead = await page.evaluate(() => RRDebug.getPlayer().x);
    assert.ok(lookahead < 20, 'the upcoming atlas loads before the distant object is visible');
    assert.deepEqual(errors, []);
    await page.close();

    // A missing primary atlas falls back to the legacy sheet rather than a permanent placeholder.
    page = await browser.newPage(); requests = []; errors = [];
    page.on('request', r => requests.push(new URL(r.url()).pathname));
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/assets/sprites/gd-sd/packed-00.png*', route => route.abort());
    await page.goto(url); await page.waitForFunction(() => window.RRDebug);
    await page.evaluate(() => {
      RRDebug.setLevel(LevelModel.importText('kA2,0;1,15,2,100,3,100;').level);
      RRDebug.setTab('play');
    });
    await page.waitForFunction(() => RRDebug.assetState().legacy.length > 0, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    assert.ok(requests.includes(legacy), 'missing primary art requests a legacy fallback');
    await page.evaluate(() => RRDebug.clearAssets());
    await page.waitForFunction(() => RRDebug.assetState().legacy.length > 0, null, { timeout: 10000 });
    assert.deepEqual(errors, []);
    await page.close();

    page = await browser.newPage(); requests = []; errors = [];
    page.on('request', r => requests.push(new URL(r.url()).pathname));
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('rr_tier', 'hd'));
    await page.goto(url); await page.waitForFunction(() => window.RRDebug);
    await page.evaluate(() => RRDebug.loadLevel(21));
    await page.waitForFunction(() => RRDebug.levels[21].data && !RRDebug.isLoading() && RRDebug.assetState().atlases.length > 0);
    await page.waitForTimeout(400);
    const hd = await page.evaluate(() => RRDebug.assetState());
    assert.ok(hd.atlases.some(p => p.indexOf('/gd-hd/') >= 0), 'high graphics loads high-resolution atlases');
    assert.deepEqual(errors, []);
    await page.close();

    page = await browser.newPage(); requests = []; errors = [];
    page.on('request', r => requests.push(new URL(r.url()).pathname));
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('rr_tier', 'none'));
    await page.goto(url); await page.waitForFunction(() => window.RRDebug);
    await page.evaluate(() => RRDebug.loadLevel(21));
    await page.waitForFunction(() => RRDebug.levels[21].data && !RRDebug.isLoading());
    await page.waitForTimeout(500);
    assert.equal(requests.filter(p => p.includes('/assets/sprites/')).length, 0, 'no-graphics mode downloads no sprites');
    assert.deepEqual(errors, []);
    console.log('On-demand asset startup, switching, fallback and no-graphics checks passed.');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
