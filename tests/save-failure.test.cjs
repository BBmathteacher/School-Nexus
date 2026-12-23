// Saving on the device: kept when it works, told once when it fails. Nothing is sent anywhere.   needs playwright
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
(async () => {
  const b = await chromium.launch({channel: process.env.PW_CHANNEL || undefined}), page = await b.newPage(), errors = [], told = []; page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => { told.push(d.message()); d.accept(); });
  await page.route('**/*', r => r.request().url() === 'https://app.test/' ? r.fulfill({contentType: 'text/html; charset=utf-8', body: fs.readFileSync(path.join(__dirname, '../index.html'))}) : r.abort());
  await page.goto('https://app.test/'); await page.evaluate(() => { db.orgs[0].mission = '合成'; save(); }); assert.deepEqual(told, []); await page.reload(); assert.equal(await page.evaluate(() => db.orgs[0].mission), '合成', 'what was saved before is read as before');
  await page.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; db.orgs[0].mission = '次'; save(); save(); });
  assert.equal(told.length, 1, 'told once, not at every change'); assert.match(told[0], /保存できませんでした/);
  await page.evaluate(() => { Storage.prototype.setItem = window.__set; save(); }); assert.equal(await page.evaluate(() => JSON.parse(localStorage.nexus01).orgs[0].mission), '次');
  assert.deepEqual(errors, []); console.log('PASS'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
