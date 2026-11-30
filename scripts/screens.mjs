// 사용법: node scripts/screens.mjs <출력 폴더> [이름=해시경로 ...]
// vite preview(4173)가 떠 있어야 함. 폰(390x844)·아이패드 가로(1180x820)로 캡처.
import fs from 'node:fs';
import { chromium } from 'playwright';

const [out, ...pairs] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const shots = pairs.length ? pairs.map(p => [p.slice(0, p.indexOf('=')), p.slice(p.indexOf('=') + 1)]) : [['apartment', '#/apartment'], ['practice', '#/practice']];
const devices = { phone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, ipad: { width: 1180, height: 820, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } };
const b = await chromium.launch();
for (const [dev, vp] of Object.entries(devices)) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor });
  const page = await ctx.newPage();
  for (const [name, hash] of shots) {
    const [h, action] = hash.split('|');
    await page.goto('about:blank');
    await page.goto('http://localhost:4173/hapseong-apartment/' + h);
    await page.waitForTimeout(400);
    if (action) for (const sel of action.split(';')) { await page.locator(sel).first().click(); await page.waitForTimeout(300); }
    await page.screenshot({ path: `${out}/${dev}-${name}.png` });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    if (sw) console.log('가로 스크롤 있음:', dev, name);
  }
  await ctx.close();
}
await b.close();
console.log('캡처 완료', out);
