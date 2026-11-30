// 사용법: node scripts/find-cropped.mjs [미리보기 폴더]
// 그림 가장자리 띠에 어두운 픽셀이 닿아 있으면 잘린 후보로 출력한다.
import * as mupdf from 'mupdf';
import fs from 'node:fs';

const drugs = JSON.parse(fs.readFileSync('data/drugs.json', 'utf8'));
const out = process.argv[2];
if (out) fs.mkdirSync(out, { recursive: true });
const BAND = 2, DARK = 140, MIN = 3;

for (const d of drugs) {
  const file = 'public/structures/drugs/' + d.id + '.png';
  if (!fs.existsSync(file)) continue;
  const img = new mupdf.Image(fs.readFileSync(file));
  const pix = img.toPixmap().convertToColorSpace(mupdf.ColorSpace.DeviceGray);
  const w = pix.getWidth(), h = pix.getHeight(), px = pix.getPixels(), n = pix.getNumberOfComponents() + (pix.getAlpha() ? 1 : 0);
  const at = (x, y) => px[(y * w + x) * n];
  const hits = { 위: 0, 아래: 0, 왼쪽: 0, 오른쪽: 0 };
  for (let x = 0; x < w; x++) for (let b = 0; b < BAND; b++) { if (at(x, b) < DARK) hits.위++; if (at(x, h - 1 - b) < DARK) hits.아래++; }
  for (let y = 0; y < h; y++) for (let b = 0; b < BAND; b++) { if (at(b, y) < DARK) hits.왼쪽++; if (at(w - 1 - b, y) < DARK) hits.오른쪽++; }
  const sides = Object.entries(hits).filter(([, v]) => v >= MIN).map(([k, v]) => `${k}${v}`);
  if (sides.length) {
    console.log(`${d.id}\t${d.name}\t${w}x${h}\t${sides.join(' ')}`);
    if (out) fs.copyFileSync(file, `${out}/${d.id}.png`);
  }
}
