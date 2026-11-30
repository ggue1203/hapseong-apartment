// 사용법: node scripts/extract-stems.mjs "<약물_암기가이드.pdf>"
// "1. 이름 어미(stem) 표" → data/stems.json [{ stem, meaning, examples }]
import fs from 'node:fs';
import { openPdf, pageLines } from './lib/pdf.mjs';
import { joinLines } from './lib/textmerge.mjs';

const doc = openPdf(process.argv[2]);
const rows = [];
let on = false, row = null;
for (let i = 0; i < doc.countPages(); i++) {
  const lines = pageLines(doc, i).sort((a, b) => a.y - b.y || a.x - b.x);
  if (lines.some(l => l.text.startsWith('1. 이름 어미'))) on = true;
  if (!on) continue;
  if (lines.some(l => /^2-1\./.test(l.text)) && rows.length) break;
  const body = lines.filter(l => !(l.y < 70 && /어미|가운데 칸|고 연습해/.test(l.text)) && !['어미', '뜻 (타겟·계열)', '자료 속 약물'].includes(l.text));
  // 어미 칸(왼쪽) 줄로 행 시작 높이를 정하고, 나머지 줄은 시작 높이가 가장 가까운(위쪽, 3pt 여유) 행에 넣는다
  const starts = body.filter(l => l.x < 60).map(l => {
    const toks = l.text.split(' ');
    let k = 0;
    while (k < toks.length && (/^-|^cef-$/.test(toks[k]) || toks[k] === '/')) k++;
    const r = { y: l.y, stem: toks.slice(0, k).join(' '), meaning: k < toks.length ? [toks.slice(k).join(' ')] : [], examples: [] };
    rows.push(r);
    return r;
  });
  for (const l of body.filter(l => l.x >= 60)) {
    const r = [...starts].reverse().find(st => st.y <= l.y + 3) ?? row;
    if (!r) continue;
    const glued = l.text.match(/^(.*[가-힣)])([a-z].*)$/); // "항우울fluoxetine, paroxetine"
    if (l.x < 160 && glued) { r.meaning.push(glued[1]); r.examples.push(glued[2]); }
    else if (l.x < 160) r.meaning.push(l.text);
    else r.examples.push(l.text);
  }
  if (starts.length) row = starts[starts.length - 1];
}
const out = rows.filter(r => r.stem).map(r => ({ stem: r.stem, meaning: joinLines(r.meaning), examples: joinLines(r.examples) }));
fs.writeFileSync('data/stems.json', JSON.stringify(out, null, 1) + '\n');
console.log('어미', out.length, '개');
