// 사용법: node scripts/screens.mjs <출력 폴더> [이름=해시경로 ...]
// vite preview(4173)가 떠 있어야 함. 폰(390x844)·아이패드 가로(1180x820)로 캡처.
import fs from 'node:fs';
import { chromium } from 'playwright';

const [out, ...pairs] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const shots = pairs.length ? pairs.map(p => [p.slice(0, p.indexOf('=')), p.slice(p.indexOf('=') + 1)]) : [['apartment', '#/apartment'], ['practice', '#/practice']];
const allDevices = { se: { width: 375, height: 667, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, phone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, ipad: { width: 1180, height: 820, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } };
const devices = Object.fromEntries(Object.entries(allDevices).filter(([k]) => (process.env.DEVICES ?? 'phone,ipad').split(',').includes(k)));
const b = await chromium.launch();
for (const [dev, vp] of Object.entries(devices)) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor });
  if (process.env.DEMO) {
    // 화면 확인용 가짜 기록: 약 절반을 풀어 본 상태
    await ctx.addInitScript(() => {
      if (localStorage.getItem('hapseong.progress.v1')) return;
      const items = {};
      const ids = [...Array(162)].map((_, i) => 'd' + String(i + 1).padStart(3, '0')).concat([...Array(164)].map((_, i) => 'b' + String(i + 1).padStart(3, '0')));
      ids.forEach((id, i) => { const r = (i * 37) % 10; if (r < 3) items[id] = { streak: 2, last: true, seen: 2, wrong: 0 }; else if (r < 5) items[id] = { streak: 1, last: true, seen: 1, wrong: 0 }; else if (r < 6) items[id] = { streak: 0, last: false, seen: 1, wrong: 1 }; });
      for (let i = 1; i <= 4; i++) items['d00' + i] = { streak: 2, last: true, seen: 2, wrong: 0 };
      localStorage.setItem('hapseong.progress.v1', JSON.stringify({ items, days: ['2026-11-29', '2026-11-30'] }));
    });
  }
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
    const sh = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    if (sh > 0) console.log('세로 스크롤', sh + 'px:', dev, name);
  }
  await ctx.close();
}
await b.close();
console.log('캡처 완료', out);
