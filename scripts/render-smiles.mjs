// 사용법: node scripts/render-smiles.mjs <json: [{id, smiles}]> <출력 폴더>
// SMILES를 RDKit으로 그려 <id>.svg로 저장한다.
import fs from 'node:fs';
import { initDraw, smilesToSvg } from './lib/draw.mjs';

const [src, outDir] = process.argv.slice(2);
if (!src || !outDir) { console.error('json 경로와 출력 폴더가 필요합니다'); process.exit(1); }
await initDraw();
const items = JSON.parse(fs.readFileSync(src, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
for (const it of items) fs.writeFileSync(`${outDir}/${it.id}.svg`, smilesToSvg(it.smiles));
console.log('그림', items.length, '개');
