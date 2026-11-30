// 사용법: node scripts/extract-drugs.mjs "<약물정리_모바일.pdf>"
// 출력: data/drugs.json, public/structures/drugs/dNNN.png
import fs from 'node:fs';
import { openPdf, readPages } from './lib/pdf.mjs';
import { joinLines } from './lib/textmerge.mjs';

const src = process.argv[2];
if (!src) { console.error('PDF 경로가 필요합니다'); process.exit(1); }

// 암기 가이드 "4. 자료 표기 주의" + 흔한 다른 표기
const EXTRA_ALIASES = {
  alfetanil: ['alfentanil'],
  pentazocin: ['pentazocine'],
  doxepine: ['doxepin'],
  hydrochlorthiazide: ['hydrochlorothiazide'],
  cyprofloxacin: ['ciprofloxacin'],
  decetaxel: ['docetaxel'],
  'isopropylantipyrine, IPA(Propyphenazone)': ['propyphenazone', 'IPA', '프로피페나존'],
};

/** "acyclovir, prodrug" → acyclovir / "L-dopa(levodopa)" → L-dopa, levodopa / "a/b" → a, b */
function nameVariants(n) {
  const out = new Set();
  const base = n.replace(/\(?\s*prodrug\s*\)?/gi, '').replace(/,\s*$/, '').trim();
  out.add(base);
  const paren = base.match(/^(.*?)\s*\((.+)\)\s*$/);
  if (paren) { out.add(paren[1].trim()); out.add(paren[2].trim()); }
  for (const v of [...out]) for (const sep of [',', '/']) if (v.includes(sep)) for (const part of v.split(sep)) out.add(part.trim());
  return [...out].filter(v => v && v.toLowerCase() !== 'prodrug');
}

const pages = readPages(openPdf(src));
const drugs = [];
let chapter = 0, chapterTitle = '';

for (let p = 2; p < pages.length; p++) { // 1~2쪽은 목차
  const lines = pages[p].text.split('\n').map(s => s.trim());
  const blocks = [];
  let cur = [];
  for (const l of lines) { if (l === '') { if (cur.length) blocks.push(cur); cur = []; } else cur.push(l); }
  if (cur.length) blocks.push(cur);

  const pageDrugs = [];
  let d = null;
  let field = null;
  for (const b of blocks) {
    for (let i = 0; i < b.length; i++) {
      const l = b[i];
      const ch = l.match(/^(\d+)장 (.+)$/);
      if (ch && b.length === 1) { chapter = +ch[1]; chapterTitle = ch[2].trim(); continue; }
      if (l === '약물타겟') { field = 'target'; continue; }
      if (l === '질환') { field = 'disease'; continue; }
      if (field === 'target' || field === 'disease') { (d[field + 'Lines'] ??= []).push(l); continue; }
      if (l.startsWith('일반 철자:')) { d.aliases.push(l.replace('일반 철자:', '').trim()); continue; }
      if (l.startsWith('구조적분류(기타)')) { d.structClass = l.replace('구조적분류(기타)', '').trim(); continue; }
      if (!d || d.targetLines && field === null) {
        // 새 약물: 이름 줄 + 다음 줄 한국어
        let name = l;
        while (name.endsWith(',') && i + 1 < b.length) name = name + ' ' + b[++i]; // 두 줄로 나뉜 이름
        d = { chapter, chapterTitle, name, nameKo: b[i + 1] ?? '', aliases: [] };
        i++;
        pageDrugs.push(d); drugs.push(d);
        continue;
      }
    }
    if (field === 'disease') field = null; // 질환 블록이 끝나면 약물 끝
  }
  const imgs = pages[p].images;
  if (imgs.length !== pageDrugs.length) {
    throw new Error(`${p + 1}쪽: 약물 ${pageDrugs.length}개, 그림 ${imgs.length}개 (${pageDrugs.map(x => x.name).join(', ')})`);
  }
  pageDrugs.forEach((x, k) => { x._png = imgs[k].png; });
}

const redrawn = fs.existsSync('data/redrawn.json') ? JSON.parse(fs.readFileSync('data/redrawn.json', 'utf8')) : [];
fs.mkdirSync('public/structures/drugs', { recursive: true });
const out = drugs.map((x, i) => {
  const id = 'd' + String(i + 1).padStart(3, '0');
  fs.writeFileSync(`public/structures/drugs/${id}.png`, x._png);
  const aliases = new Set([...x.aliases, ...nameVariants(x.name), ...nameVariants(x.nameKo)]);
  for (const a of EXTRA_ALIASES[x.name] ?? []) aliases.add(a);
  aliases.delete(x.name); aliases.delete(x.nameKo);
  const isRedrawn = redrawn.some(r => r.id === id);
  return {
    id, chapter: x.chapter, chapterTitle: x.chapterTitle, name: x.name, nameKo: x.nameKo,
    aliases: [...aliases], target: joinLines(x.targetLines ?? []), disease: joinLines(x.diseaseLines ?? []),
    ...(x.structClass ? { structClass: x.structClass } : {}),
    image: `structures/drugs/${id}.${isRedrawn ? 'svg' : 'png'}`, redrawn: isRedrawn,
  };
});
fs.writeFileSync('data/drugs.json', JSON.stringify(out, null, 1) + '\n');
// 정답표와 맞대기용 원래 줄 (extract-drug-exams.mjs가 읽음)
fs.mkdirSync('scripts/.cache', { recursive: true });
fs.writeFileSync('scripts/.cache/drug-lines.json', JSON.stringify(drugs.map((x, i) => ({ id: out[i].id, target: x.targetLines ?? [], disease: x.diseaseLines ?? [] }))));
console.log('약물', out.length, '개 · 장', new Set(out.map(x => x.chapter)).size, '개');
