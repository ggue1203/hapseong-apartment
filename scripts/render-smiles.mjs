// 사용법: node scripts/render-smiles.mjs <json: [{id, smiles}]> <출력 폴더>
// SMILES를 RDKit으로 그려 <id>.svg로 저장한다.
import fs from 'node:fs';
import initRDKitModule from '@rdkit/rdkit';

const [src, outDir] = process.argv.slice(2);
if (!src || !outDir) { console.error('json 경로와 출력 폴더가 필요합니다'); process.exit(1); }
const RDKit = await initRDKitModule();
const items = JSON.parse(fs.readFileSync(src, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });

const W = +(process.env.W || 420), H = +(process.env.H || 320);
let bad = 0;
for (const it of items) {
  if (!it.smiles) continue;
  const mol = RDKit.get_mol(it.smiles);
  if (!mol || !mol.is_valid()) { console.error('SMILES 오류', it.id, it.name, it.smiles); bad++; continue; }
  try { mol.set_new_coords(true); mol.straighten_depiction?.(); } catch { /* 좌표는 기본값 사용 */ }
  let svg = mol.get_svg_with_highlights(JSON.stringify({
    width: W, height: H, bondLineWidth: 2, padding: 0.05,
    addStereoAnnotation: false, clearBackground: false, minFontSize: 15, explicitMethyl: false,
    atomColourPalette: { 0: [0, 0, 0], 1: [0, 0, 0], 6: [0, 0, 0], 7: [0, 0, 0], 8: [0, 0, 0], 9: [0, 0, 0], 15: [0, 0, 0], 16: [0, 0, 0], 17: [0, 0, 0], 35: [0, 0, 0], 53: [0, 0, 0] },
  }));
  svg = svg.replace(/<\?xml[^>]*>\s*/, '');
  fs.writeFileSync(`${outDir}/${it.id}.svg`, svg);
  mol.delete();
}
console.log('그림', items.length - bad, '개', bad ? `(오류 ${bad})` : '');
if (bad) process.exit(1);
