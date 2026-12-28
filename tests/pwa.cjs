// Run after node web/build.mjs. Serve under the same subpath as GitHub Pages.
const assert = require('node:assert/strict');
const http = require('node:http');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');

const root = '/Ear_training_app/';
const read = name => readFileSync(__dirname + '/../build/pages/' + name);
const hash = data => createHash('sha256').update(data).digest('hex');
const mime = {html:'text/html', js:'text/javascript', css:'text/css', png:'image/png',
  webmanifest:'application/manifest+json'};
let version = 1;
let downloads = 0;
const original = read('index.html').toString();
const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const name = pathname.slice(root.length) || 'index.html';
  if (!pathname.startsWith(root) || !/^[\w/-]+\.[a-z]+$/.test(name)) {
    return res.writeHead(404).end();
  }
  let bytes;
  try { bytes = read(name); } catch { return res.writeHead(404).end(); }
  if (name === 'audio/piano.js') downloads++;
  if (version > 1) {
    // The intermediate release returns a truncated HTML file.
    const html = original.replace('<body>', '<body data-revision="' + version + '">');
    if (name === 'index.html') bytes = version === 2 ? html.slice(0, 100) : html;
    if (name === 'sw.js') bytes = bytes.toString()
      .replace(hash(original), hash(html))
      .replace(/const VERSION = "[^"]+"/, 'const VERSION = "test-' + version + '"');
  }
  res.setHeader('Content-Type', mime[name.split('.').pop()]);
  res.setHeader('Cache-Control', name === 'sw.js' ? 'no-cache' : 'max-age=600');
  res.end(bytes);
});

async function test() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + root;
  const browser = await chromium.launch({channel:'chrome', args:['--mute-audio']});
  try {
    const context = await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert.equal(await page.locator('#toast').textContent(), '听阶已可离线使用');
    const keys = () => page.evaluate(() => caches.keys());
    const initial = await keys();
    assert.equal(initial.length, 1);
    console.log('Initial piano requests:', downloads);
    const initialDownloads = downloads;
    await page.evaluate(() => caches.open('unrelated-site'));
    await context.setOffline(true);
    await page.goto('about:blank');
    const offline = await page.goto(url + '?offline');
    assert(offline.fromServiceWorker());
    assert.equal(await page.locator('.mcard').count(), 25);
    assert.equal(await page.evaluate(async () => {
      const ctx = new OfflineAudioContext(2,44100,44100);
      const decoded = await Promise.all(pianoSamples().map(s => loadSample(ctx, s)));
      return decoded.filter(b => b.duration > 0).length;
    }), 21);
    console.log('Offline cold load, all exercises and 21 piano recordings passed');
    await page.tap('[data-act="start:0"]');
    await page.waitForFunction(() => session?.seen);
    const revision = () => page.evaluate(() => document.body.dataset.revision);
    version = 2;
    await context.setOffline(false);
    await page.waitForFunction(async () => (await caches.keys()).some(k => k.endsWith(':test-2')));
    await page.waitForFunction(async () => !(await navigator.serviceWorker.ready).installing);
    assert((await keys()).includes(initial[0]));
    assert.equal(await page.evaluate(async () => (await (await fetch('./')).text()).includes('data-revision')), false);
    console.log('An incomplete update left the previous release available');
    version = 3;
    await page.evaluate(() => navigator.serviceWorker.addEventListener('controllerchange', () => {
      window.updated = true;
    }));
    await page.evaluate(async () => (await navigator.serviceWorker.ready).update());
    await page.waitForFunction(() => window.updated);
    assert.equal(await revision(), undefined);
    assert(await page.evaluate(() => session?.seen));
    await page.tap('[data-act="leave"]');
    await page.waitForFunction(() => document.body.dataset.revision === '3');
    assert.equal(downloads, initialDownloads);
    assert.deepEqual((await keys()).sort(), ['tingjie:' + url + ':test-3', 'unrelated-site']);
    await context.setOffline(true);
    await page.reload();
    assert.equal(await revision(), '3');
    assert.deepEqual(errors, []);
    console.log('Update waited for home, reused audio, preserved other caches and worked offline');
  } finally {
    await browser.close();
  }
}
test().catch(err => { console.error(err); process.exitCode = 1; }).finally(() => server.close());
