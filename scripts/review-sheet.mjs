// 사용법: node scripts/review-sheet.mjs <data.json> <출력 png> [id...]
// 데이터의 그림(png/svg)을 이름과 함께 격자로 모아 캡처한다. (검수용)
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const [dataFile, out, ...ids] = process.argv.slice(2);
const all = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
const items = ids.length ? all.filter(x => ids.includes(x.id)) : all;
const cols = +(process.env.COLS || 4);
const cells = items.map(x => {
  const f = path.resolve('public', x.image);
  const data = fs.readFileSync(f);
  const mime = f.endsWith('.svg') ? 'image/svg+xml' : 'image/png';
  return `<figure><img src="data:${mime};base64,${data.toString('base64')}"><figcaption>${x.id} · ${x.name}</figcaption></figure>`;
}).join('');
const html = `<style>body{margin:0;font:14px sans-serif;background:#fff}main{display:grid;grid-template-columns:repeat(${cols},300px);gap:0}
figure{margin:0;border:1px solid #c55;height:270px;display:flex;flex-direction:column}img{flex:1;min-height:0;object-fit:contain;padding:6px}figcaption{padding:2px 6px;background:#f3f3f3}</style><main>${cells}</main>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: cols * 300, height: 300 } });
await p.setContent(html);
await p.screenshot({ path: out, fullPage: true });
await b.close();
console.log(out, items.length);
