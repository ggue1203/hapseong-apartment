// 사용법: node scripts/extract-basic-exams.mjs "<Downloads 폴더>" [--names]
// 구조암기_예비시험_A형/B형.pdf → data/basic-exams.json
// --names: 정답 이름 목록만 scripts/.cache/basic-names.json에 쓴다(basics.json 작성용)
import fs from 'node:fs';
import path from 'node:path';
import { openPdf, pageLines } from './lib/pdf.mjs';

const dir = process.argv[2];
const namesOnly = process.argv.includes('--names');
const FORMS = [{ id: 'basic-A', title: '구조암기 예비시험 A형', file: '구조암기_예비시험_A형.pdf' }, { id: 'basic-B', title: '구조암기 예비시험 B형', file: '구조암기_예비시험_B형.pdf' }];
const NOISE = /^(H|OH|HO|CHO|CH2OH|CH|2|O|정답 ·.*|Ⅰ.*|Ⅱ.*|Ⅲ.*|I+\..*|구조는 .*|이름 \/ 3자리 \/ 1자리|이름|점수|.*\(\d+문항\))$/;

/** 번호와 글 줄을 짝짓는다. 같은 줄(오른쪽)에 있으면 그 번호, 아니면 위쪽·왼쪽에서 가장 가까운 번호 */
function pairUp(lines) {
  const nums = lines.filter(l => /^\d{1,3}$/.test(l.text));
  const texts = lines.filter(l => !/^\d{1,3}$/.test(l.text) && !NOISE.test(l.text));
  const out = new Map();
  const listed = []; // 같은 줄 번호와 짝지어진 줄 {x, y, k} — 목록형(Ⅰ부) 이어지는 줄용
  for (const t of [...texts].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const same = nums.filter(n => Math.abs(n.y - t.y) < 4 && n.x < t.x && t.x - n.x < 40).sort((a, b) => b.x - a.x)[0];
    let k;
    if (same) { k = +same.text; listed.push({ x: t.x, y: t.y, k }); }
    else {
      const cont = listed.filter(c => Math.abs(c.x - t.x) < 4 && c.y < t.y && t.y - c.y < 20).pop();
      if (cont) k = cont.k;
      else {
        const cx = (t.x + t.x1) / 2;
        const above = nums.filter(n => n.y < t.y - 2 && n.x <= cx).sort((a, b) => b.y - a.y || b.x - a.x)[0];
        if (!above) continue;
        k = +above.text;
      }
    }
    out.set(k, (out.has(k) ? out.get(k) + ' ' : '') + t.text);
  }
  return out;
}

/** 문제 쪽: "79 Thionyl chloride" 형식 */
function readPrompts(lines) {
  const out = new Map();
  let lastByCol = [];
  for (const l of [...lines].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const m = l.text.match(/^(\d{1,3}) (.+)$/);
    if (m) { out.set(+m[1], m[2]); lastByCol.push({ x: l.x, k: +m[1] }); continue; }
    if (NOISE.test(l.text) || /^\d{1,3}$/.test(l.text)) continue;
    const prev = lastByCol.filter(c => Math.abs(c.x - l.x) < 30).pop();
    if (prev) out.set(prev.k, out.get(prev.k) + ' ' + l.text);
  }
  return out;
}

const fix = s => s.replace(/- (?=[a-z0-9])/g, '-').replace(/\s+/g, ' ').trim();

const result = [];
for (const f of FORMS) {
  const doc = openPdf(path.join(dir, f.file));
  const answers = new Map(), prompts = new Map();
  let inAnswers = false;
  for (let i = 0; i < doc.countPages(); i++) {
    const lines = pageLines(doc, i);
    if (lines.some(l => l.text.startsWith('정답 ·'))) inAnswers = true;
    const m = inAnswers ? pairUp(lines) : readPrompts(lines);
    for (const [k, v] of m) (inAnswers ? answers : prompts).set(k, (inAnswers && answers.has(k) ? answers.get(k) + ' ' : '') + v);
  }
  const items = [...answers.keys()].sort((a, b) => a - b).map(no => ({ no, answer: fix(answers.get(no)), prompt: prompts.has(no) ? fix(prompts.get(no)) : undefined }));
  result.push({ ...f, items });
  console.log(f.title, items.length, '문항');
}

if (namesOnly) {
  fs.mkdirSync('scripts/.cache', { recursive: true });
  fs.writeFileSync('scripts/.cache/basic-names.json', JSON.stringify(result.map(r => ({ id: r.id, items: r.items })), null, 1));
  process.exit(0);
}

const basics = JSON.parse(fs.readFileSync('data/basics.json', 'utf8'));
const byAnswer = new Map(basics.map(b => [b.answer, b]));
const missing = [];
const exams = result.map(r => ({
  id: r.id, title: r.title, kind: 'basic',
  items: r.items.map(it => {
    const b = byAnswer.get(it.answer);
    if (!b) missing.push(`${r.id} ${it.no} "${it.answer}"`);
    const mode = it.no <= 78 ? 'basic-name' : b?.category === 'peptide' ? 'peptide-draw' : 'basic-draw';
    return { no: it.no, ref: b?.id ?? '?', mode, ...(mode !== 'basic-name' && it.prompt ? { prompt: it.prompt } : {}) };
  }),
}));
if (missing.length) { console.error('basics.json에 없는 정답:\n' + missing.join('\n')); process.exit(1); }
fs.writeFileSync('data/basic-exams.json', JSON.stringify(exams, null, 1) + '\n');
