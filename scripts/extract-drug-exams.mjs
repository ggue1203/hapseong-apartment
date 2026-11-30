// 사용법: node scripts/extract-drug-exams.mjs "<합성학 아파트 폴더>"
// 먼저 extract-drugs.mjs를 실행해야 함.
// 출력: data/drug-exams.json, data/answer-key.json, data/drugs.json(타겟·질환 띄어쓰기 보정)
import fs from 'node:fs';
import path from 'node:path';
import { openPdf, pageLines } from './lib/pdf.mjs';
import { joinLines, mergeSources } from './lib/textmerge.mjs';

const dir = process.argv[2];
if (!dir) { console.error('폴더 경로가 필요합니다'); process.exit(1); }

const EXAMS = [
  { id: 'drug-A', title: '약물 실전형 A형', file: '약물구조시험_실전형_A형.pdf' },
  { id: 'drug-B', title: '약물 실전형 B형', file: '약물구조시험_실전형_B형.pdf' },
  { id: 'drug-ch01', title: '약물 1~10장', file: '약물구조시험_01-10장.pdf' },
  { id: 'drug-ch11', title: '약물 11~20장', file: '약물구조시험_11-20장.pdf' },
  { id: 'drug-ch21', title: '약물 21~31장', file: '약물구조시험_21-31장.pdf' },
];

const drugs = JSON.parse(fs.readFileSync('data/drugs.json', 'utf8'));
const cache = JSON.parse(fs.readFileSync('scripts/.cache/drug-lines.json', 'utf8'));
const key = s => s.toLowerCase().replace(/[\s,]/g, '');
const byName = new Map(drugs.map(d => [key(d.name), d]));

/** 정답표 행: { no, nameLines, target: [], disease: [] } */
function readAnswerRows(doc) {
  const rows = [];
  let started = false, cols = null, row = null;
  for (let i = 0; i < doc.countPages(); i++) {
    const lines = pageLines(doc, i);
    if (!started) { if (!lines.some(l => l.text.startsWith('정답 ·'))) continue; started = true; }
    const h = { name: lines.find(l => l.text === '약물명'), target: lines.find(l => l.text === '약물타겟'), disease: lines.find(l => l.text === '질환') };
    if (h.name && h.target && h.disease) cols = { name: h.name.x - 3, target: h.target.x - 3, disease: h.disease.x - 3 };
    const headerY = h.name ? h.name.y + 5 : 0;
    const body = lines.filter(l => l.y > headerY);
    // 번호 줄로 행 시작 y를 정하고, 나머지 줄은 시작 y가 가장 가까운(위쪽) 행에 넣는다
    const starts = body.filter(l => l.x < cols.name && /^\d+$/.test(l.text)).sort((a, b) => a.y - b.y);
    const pageRows = starts.map(l => ({ y: l.y, row: { no: +l.text, nameLines: [], target: [], disease: [] } }));
    for (const pr of pageRows) rows.push(pr.row);
    for (const l of body.sort((a, b) => a.y - b.y || a.x - b.x)) {
      if (starts.includes(l)) continue;
      const pr = [...pageRows].reverse().find(r => r.y <= l.y + 4);
      const target = pr ? pr.row : row; // 쪽 맨 위 이어지는 줄은 이전 쪽 마지막 행
      if (!target) continue;
      if (l.x >= cols.disease) target.disease.push(l.text);
      else if (l.x >= cols.target) target.target.push(l.text);
      else if (l.x >= cols.name) target.nameLines.push(l.text);
    }
    if (pageRows.length) row = pageRows[pageRows.length - 1].row;
  }
  return rows;
}

const examsOut = [], keyOut = [];
const sources = new Map(); // drug id → { target: [lines[]], disease: [lines[]] }
for (const c of cache) sources.set(c.id, { target: [c.target], disease: [c.disease] });

for (const e of EXAMS) {
  const rows = readAnswerRows(openPdf(path.join(dir, e.file)));
  const items = [];
  for (const r of rows) {
    const koIdx = r.nameLines.findIndex(l => /[가-힣]/.test(l));
    const name = r.nameLines.slice(0, koIdx < 0 ? 1 : koIdx).join(' ');
    const d = byName.get(key(name));
    if (!d) throw new Error(`${e.file} ${r.no}번 "${name}"을(를) 약물 목록에서 못 찾음`);
    items.push({ no: r.no, ref: d.id, mode: 'drug-id' });
    keyOut.push({ exam: e.id, no: r.no, id: d.id, name: d.name, target: joinLines(r.target), disease: joinLines(r.disease) });
    sources.get(d.id).target.push(r.target);
    sources.get(d.id).disease.push(r.disease);
  }
  examsOut.push({ id: e.id, title: e.title, kind: 'drug', items });
  console.log(e.title, items.length, '문항');
}

// 원본끼리 맞대서 띄어쓰기 보정
const mismatch = [];
for (const d of drugs) {
  const s = sources.get(d.id);
  for (const f of ['target', 'disease']) {
    const merged = mergeSources(s[f]);
    if (merged === null) mismatch.push(`${d.name} ${f}: ${s[f].map(x => JSON.stringify(joinLines(x))).join(' / ')}`);
    else d[f] = merged;
  }
}
if (mismatch.length) console.log('글자가 다른 항목(모바일 정리본 유지):\n' + mismatch.join('\n'));

fs.writeFileSync('data/drugs.json', JSON.stringify(drugs, null, 1) + '\n');
fs.writeFileSync('data/drug-exams.json', JSON.stringify(examsOut, null, 1) + '\n');
fs.writeFileSync('data/answer-key.json', JSON.stringify(keyOut, null, 1) + '\n');
