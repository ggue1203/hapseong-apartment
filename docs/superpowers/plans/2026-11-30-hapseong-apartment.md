# 합성학 아파트 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 약물 162개·기초 구조 164개(화합물 160 + 펩타이드 4)를 폰·아이패드에서 문제로 풀고, 합성학 아파트에 불을 켜 가며 시험(12-03 09:30)을 대비하는 오프라인 웹앱.

**Architecture:** 원본 PDF에서 글자·그림을 뽑는 Node 스크립트가 `data/*.json`과 `public/structures/`를 만들고(한 번만 실행, 결과를 커밋), React 앱은 이 정적 데이터만 읽는다. 채점·보기 만들기·판 진행·아파트 상태는 React와 분리된 순수 함수 모듈로 두고 Vitest로 검사한다. 기록은 localStorage.

**Tech Stack:** Vite 6 + React 18 + TypeScript, Vitest, vite-plugin-pwa, @rdkit/rdkit(스크립트 전용, 2025.3.4-1.0.0), mupdf(스크립트 전용, 1.26.4), Playwright(화면 캡처), GitHub Actions → GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-11-30-hapseong-apartment-design.md`

## Global Constraints

- 12-02 (수) 밤 이후 코드 변경 없음. 밀리면 Task 12(아파트) 축소, Task 1~11 우선.
- 원본 PDF는 저장소에 넣지 않는다. 스크립트는 PDF 경로를 인자로 받는다.
- 화면 문구는 한국어. 약물명·타겟·질환은 자료 문구 그대로.
- 태블릿 배치 기준: `(min-width: 900px) and (orientation: landscape)`.
- 터치 목표 44px 이상. 이름 입력 칸은 `autocapitalize="off" autocorrect="off" spellcheck={false}`.
- 아미노산 L-형, 당 D-형.
- 소리 없음.
- localStorage 접근은 모두 try/catch. 실패해도 앱은 동작.
- 배포 주소 base: `/hapseong-apartment/`.

## File Structure

```
scripts/
  lib/pdf.mjs              # mupdf로 PDF 열기·쪽 글자·그림 꺼내기
  extract-drugs.mjs        # 약물정리_모바일.pdf → data/drugs.json + public/structures/drugs/*.png
  extract-drug-exams.mjs   # 실전형 A·B, 장별 3종 → data/drug-exams.json + data/answer-key.json
  find-cropped.mjs         # 가장자리에 선이 닿은 그림 후보 → stdout + scratch 미리보기
  render-smiles.mjs        # data/redrawn.json, data/basics.json의 smiles → SVG
data/
  drugs.json  basics.json  redrawn.json  drug-exams.json  basic-exams.json  answer-key.json
public/structures/drugs/  public/structures/basics/
src/
  types.ts                 # Drug, Basic, Exam, QuestionMode, Attempt 타입
  data.ts                  # json import + id로 찾기
  lib/rng.ts               # 시드 난수
  grade/name.ts            # 이름 채점
  quiz/choices.ts          # 4지선다 보기
  quiz/session.ts          # 판 진행(틀린 문항 재출제)
  store/progress.ts        # 문항 기록·호수 상태·연속 기록
  hooks/useLayout.ts       # 'phone' | 'tablet'
  components/Structure.tsx  NameInput.tsx  ChoiceList.tsx  DrawPad.tsx  StructureChoice.tsx
  screens/Home.tsx Practice.tsx DrugQuestion.tsx BasicQuestion.tsx MockExam.tsx Result.tsx Browse.tsx Apartment.tsx Settings.tsx
  App.tsx main.tsx styles.css
tests/ (src 옆 *.test.ts)
```

---

### Task 1: 프로젝트 뼈대 + 배포

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/hooks/useLayout.ts`, `.github/workflows/deploy.yml`, `public/icon.svg`

**Interfaces:**
- Produces: `useLayout(): 'phone' | 'tablet'`; CSS 토큰(`--bg --fg --muted --accent --ok --bad --line --card`); `App`의 탭 라우팅(`'apartment' | 'practice' | 'exam' | 'browse' | 'settings'`, 해시 `#/practice` 등).

- [ ] **Step 1: 의존성 설치**

```bash
npm create vite@6.1.0 . -- --template react-ts   # 빈 폴더가 아니면 수동 생성
npm i react@18.3.1 react-dom@18.3.1
npm i -D vite@6.0.11 @vitejs/plugin-react@4.3.4 typescript@5.7.3 vitest@3.0.5 vite-plugin-pwa@0.21.1 @types/react@18.3.18 @types/react-dom@18.3.5
```

- [ ] **Step 2: vite.config.ts**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  base: '/hapseong-apartment/',
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    workbox: { globPatterns: ['**/*.{js,css,html,svg,png,json}'], maximumFileSizeToCacheInBytes: 5_000_000 },
    manifest: { name: '합성학 아파트', short_name: '합성학', display: 'standalone', background_color: '#f6f3ee', theme_color: '#1f2a44',
      icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
  })],
  test: { environment: 'node' },
});
```

- [ ] **Step 3: useLayout**

```ts
import { useEffect, useState } from 'react';
const Q = '(min-width: 900px) and (orientation: landscape)';
export function useLayout(): 'phone' | 'tablet' {
  const get = () => (typeof matchMedia !== 'undefined' && matchMedia(Q).matches ? 'tablet' : 'phone');
  const [v, set] = useState(get);
  useEffect(() => { const m = matchMedia(Q); const f = () => set(get()); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return v;
}
```

- [ ] **Step 4: App 셸** — 폰: 하단 탭 5개, 태블릿: 왼쪽 세로 메뉴. 해시 라우팅. 빈 화면 5개.
- [ ] **Step 5: deploy.yml** — `actions/checkout@v4`, `actions/setup-node@v4`(node 22), `npm ci && npm test -- --run && npm run build`, `actions/upload-pages-artifact@v3`(dist), `actions/deploy-pages@v4`. 저장소 Pages 소스를 GitHub Actions로 설정: `gh api -X POST repos/ggue1203/hapseong-apartment/pages -f build_type=workflow`.
- [ ] **Step 6: 확인** — `npm run build` 성공, `npx vite preview`에서 탭 이동.
- [ ] **Step 7: Commit** `chore: Vite+React 뼈대, PWA, Pages 배포`

### Task 2: 약물 데이터 추출

**Files:**
- Create: `scripts/lib/pdf.mjs`, `scripts/extract-drugs.mjs`, `scripts/extract-drug-exams.mjs`, `src/types.ts`, `src/data.ts`, `src/data.test.ts`
- Output: `data/drugs.json`, `data/drug-exams.json`, `data/answer-key.json`, `public/structures/drugs/d001.png …`

**Interfaces:**
- Produces: 설계서 4장의 `Drug` 타입. `Exam = { id; title; kind: 'drug'|'basic'; items: { no: number; ref: string; mode: QuestionMode }[] }`, `QuestionMode = 'drug-id' | 'basic-name' | 'basic-draw' | 'peptide-draw'`. `data.ts`: `drugs: Drug[]`, `basics: Basic[]`, `exams: Exam[]`, `drugById(id)`, `basicById(id)`.

파싱 규칙(약물정리_모바일.pdf 글자 흐름):
- `^(\d+)장 (.+)$` → 장 시작.
- 약물 블록: 이름 줄, 한국어 줄, 선택 `일반 철자: X` → aliases, 선택 `구조적분류(기타) X`, `약물타겟`, 다음 줄들(빈 줄 전까지 이어 붙임, 줄바꿈은 공백) = target, `질환`, 다음 줄들(빈 줄 전까지) = disease.
- 1~2쪽 목차와 `===== PAGE` 줄은 건너뜀.
- 그림: 쪽 순서대로 나온 162장이 약물 순서와 같다(블록 수 = 그림 수 = 162를 검사). 같은 쪽 안에서는 y 좌표 순서.
- 암기 가이드 "4. 자료 표기 주의" 8건은 aliases에 수동 표로 추가(alfentanil, pentazocine, doxepin, hydrochlorothiazide, ciprofloxacin, docetaxel). 쉼표로 묶인 이름("isoflurane, desflurane")은 각각도 aliases에 추가.
- 실전형 A·B 정답표 쪽(“정답 · A형” 이후): 번호, 약물명, `한국어 · N장`, 타겟, 질환. 문항 순서를 이름으로 drugs에 연결 → `drug-exams.json`(실전 A, 실전 B, 1-10장, 11-20장, 21-31장) 및 `answer-key.json`(이름·타겟·질환 원문).

- [ ] **Step 1: 실패하는 데이터 테스트**

```ts
// src/data.test.ts
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import drugs from '../data/drugs.json';
import key from '../data/answer-key.json';
import drugExams from '../data/drug-exams.json';
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
describe('drugs.json', () => {
  it('162개, id 중복 없음', () => { expect(drugs.length).toBe(162); expect(new Set(drugs.map(d => d.id)).size).toBe(162); });
  it('그림 파일이 모두 있다', () => { for (const d of drugs) expect(fs.existsSync('public/' + d.image), d.image).toBe(true); });
  it('실전형 정답표와 타겟·질환이 같다', () => {
    for (const k of key as { name: string; target: string; disease: string }[]) {
      const d = drugs.find(x => x.name === k.name);
      expect(d, k.name).toBeTruthy();
      expect(norm(d!.target)).toBe(norm(k.target));
      expect(norm(d!.disease)).toBe(norm(k.disease));
    }
  });
  it('시험 문항 ref가 모두 존재', () => { for (const e of drugExams) for (const it of e.items) expect(drugs.some(d => d.id === it.ref), it.ref).toBe(true); });
  it('실전형 A·B 각 80문항', () => { expect(drugExams.find(e => e.id === 'drug-A')!.items.length).toBe(80); expect(drugExams.find(e => e.id === 'drug-B')!.items.length).toBe(80); });
});
```

- [ ] **Step 2: `npx vitest run src/data.test.ts`** → FAIL(파일 없음)
- [ ] **Step 3: 스크립트 작성 후 실행**

```bash
node scripts/extract-drugs.mjs "/mnt/c/Users/lbk28/Downloads/합성학 아파트/약물정리_모바일.pdf"
node scripts/extract-drug-exams.mjs "/mnt/c/Users/lbk28/Downloads/합성학 아파트"
```

- [ ] **Step 4: 테스트 PASS까지 파서 수정.** 정답표와 다른 항목은 줄바꿈·하이픈 차이인지 눈으로 확인하고, 자료 원문(정답표)을 우선.
- [ ] **Step 5: Commit** `feat: 약물 162개 데이터·구조 그림 추출`

### Task 3: 잘린 그림 찾기·다시 그리기

**Files:**
- Create: `scripts/find-cropped.mjs`, `scripts/render-smiles.mjs`, `data/redrawn.json`
- Modify: `data/drugs.json`(image·redrawn), `src/data.test.ts`

**Interfaces:**
- `data/redrawn.json`: `{ id: string; name: string; smiles: string; reason: string }[]`
- `render-smiles.mjs <json> <outDir>`: 각 항목 `{id, smiles}` → `<outDir>/<id>.svg` (RDKit `get_svg_with_highlights(JSON.stringify({width:400,height:300,bondLineWidth:1.6,addStereoAnnotation:false,clearBackground:false}))`, 검은 선, 원자 글자 색은 기본).

- [ ] **Step 1: 후보 찾기** — PNG를 디코드(mupdf Pixmap)해 위/아래/좌/우 가장자리 2px 띠에 밝기 < 128인 픽셀이 3개 이상이면 후보. 후보 목록 출력 + scratchpad에 후보 그림 모음.
- [ ] **Step 2: 눈으로 확인** — 후보 그림을 하나씩 열어 실제로 원자·결합이 잘렸는지 판정. 확정분만 `redrawn.json`에 SMILES와 이유 기록(SMILES는 PubChem 기준 구조, 염 형태는 자료 그림 따름).
- [ ] **Step 3: 데이터 테스트 추가**

```ts
import redrawn from '../data/redrawn.json';
it('새로 그린 약물은 svg를 쓴다', () => { for (const r of redrawn) { const d = drugs.find(x => x.id === r.id)!; expect(d.redrawn).toBe(true); expect(d.image).toMatch(/\.svg$/); } });
```

- [ ] **Step 4: `node scripts/render-smiles.mjs data/redrawn.json public/structures/drugs`** 후 drugs.json의 image를 `.svg`로 바꾸는 단계는 extract-drugs.mjs 끝에서 redrawn.json을 읽어 반영(다시 실행해도 유지).
- [ ] **Step 5: SVG를 눈으로 확인**(원본과 같은 약물인지), 테스트 PASS.
- [ ] **Step 6: Commit** `feat: 잘린 약물 구조 N개 새로 그림` — 커밋 메시지에 약물 이름 목록.

### Task 4: 이름 채점

**Files:** Create `src/grade/name.ts`, `src/grade/name.test.ts`

**Interfaces:**
- Produces: `normalizeName(s: string): string`; `gradeName(input: string, answers: string[]): { ok: boolean; exact: boolean; matched?: string }`; `allowedDistance(len: number): number`.

- [ ] **Step 1: 실패하는 테스트**

```ts
import { describe, it, expect } from 'vitest';
import { normalizeName, gradeName, allowedDistance } from './name';
describe('normalizeName', () => {
  it('소문자·공백·기호 제거', () => expect(normalizeName(' Dabigatran-Etexilate ')).toBe('dabigatranetexilate'));
  it('그리스 문자 통일', () => expect(normalizeName('β-Keto acid')).toBe(normalizeName('beta keto acid')));
  it("프라임·괄호 제거", () => expect(normalizeName("dAMP (2'-deoxy)")).toBe('damp2deoxy'));
});
describe('allowedDistance', () => {
  it('6자 이하 0, 7~10자 1, 11자 이상 2', () => { expect(allowedDistance(6)).toBe(0); expect(allowedDistance(7)).toBe(1); expect(allowedDistance(10)).toBe(1); expect(allowedDistance(11)).toBe(2); });
});
describe('gradeName', () => {
  const ans = ['alfetanil', 'alfentanil', '알펜타닐'];
  it('정확히 맞음', () => expect(gradeName('Alfentanil', ans)).toEqual({ ok: true, exact: true, matched: 'alfentanil' }));
  it('한국어 발음', () => expect(gradeName('알펜타닐', ans).ok).toBe(true));
  it('오타 1자 허용(7~10자)', () => expect(gradeName('alfentanl', ans)).toMatchObject({ ok: true, exact: false }));
  it('짧은 이름은 오타 불허', () => expect(gradeName('urae', ['urea']).ok).toBe(false));
  it('빈 입력은 오답', () => expect(gradeName('  ', ans).ok).toBe(false));
  it('완전히 다른 이름', () => expect(gradeName('fentanyl', ['diazepam']).ok).toBe(false));
});
```

- [ ] **Step 2: FAIL 확인** `npx vitest run src/grade`
- [ ] **Step 3: 구현**

```ts
const GREEK: Record<string, string> = { 'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta' };
export function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[αβγδ]/g, c => GREEK[c]).replace(/[\s\-–,()[\]'"’`·.]/g, '');
}
export function allowedDistance(len: number): number { return len <= 6 ? 0 : len <= 10 ? 1 : 2; }
function lev(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]; dp[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = dp[j]; dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return dp[b.length];
}
export function gradeName(input: string, answers: string[]): { ok: boolean; exact: boolean; matched?: string } {
  const x = normalizeName(input);
  if (!x) return { ok: false, exact: false };
  let best: { d: number; a: string } | null = null;
  for (const a of answers) {
    const n = normalizeName(a);
    if (n === x) return { ok: true, exact: true, matched: a };
    const d = lev(x, n);
    if (d <= allowedDistance(n.length) && (!best || d < best.d)) best = { d, a };
  }
  return best ? { ok: true, exact: false, matched: best.a } : { ok: false, exact: false };
}
```

- [ ] **Step 4: PASS 확인**
- [ ] **Step 5: Commit** `feat: 이름 채점(오타·별칭·한국어)`

### Task 5: 4지선다 보기 + 시드 난수

**Files:** Create `src/lib/rng.ts`, `src/quiz/choices.ts`, `src/quiz/choices.test.ts`

**Interfaces:**
- Produces: `makeRng(seed: number): () => number` (mulberry32); `shuffle<T>(arr: T[], rnd: () => number): T[]`; `makeChoices(opts: { correct: string; pool: { text: string; near: boolean }[]; rnd: () => number; n?: number }): { options: string[]; answerIndex: number }` — `near`가 true인 보기를 최소 1개 포함(있으면), 정답과 `normalizeName`이 같은 보기 제외, 보기끼리 중복 제외.

- [ ] **Step 1: 실패하는 테스트**

```ts
import { describe, it, expect } from 'vitest';
import { makeRng, shuffle } from '../lib/rng';
import { makeChoices } from './choices';
const pool = [
  { text: 'GABAA allosteric agonist', near: true },
  { text: 'GABAA  allosteric agonist', near: true },
  { text: 'opioid receptor agonist', near: true },
  { text: 'D2 antagonist', near: false },
  { text: 'H1 antagonist', near: false },
  { text: 'ACE inhibitor', near: false },
];
describe('makeChoices', () => {
  it('4개, 정답은 정확히 1개, 중복 없음', () => {
    for (let s = 1; s < 50; s++) {
      const r = makeChoices({ correct: 'GABAA allosteric agonist', pool, rnd: makeRng(s) });
      expect(r.options).toHaveLength(4);
      expect(r.options[r.answerIndex]).toBe('GABAA allosteric agonist');
      expect(new Set(r.options.map(o => o.replace(/\s+/g, ' '))).size).toBe(4);
    }
  });
  it('가까운 보기를 최소 1개 포함', () => {
    for (let s = 1; s < 50; s++) {
      const r = makeChoices({ correct: 'D2 antagonist', pool, rnd: makeRng(s) });
      expect(r.options.some(o => o.includes('GABAA') || o.includes('opioid'))).toBe(true);
    }
  });
  it('같은 시드면 같은 결과', () => {
    expect(makeChoices({ correct: 'ACE inhibitor', pool, rnd: makeRng(7) })).toEqual(makeChoices({ correct: 'ACE inhibitor', pool, rnd: makeRng(7) }));
  });
  it('shuffle은 원소를 보존', () => expect(shuffle([1, 2, 3, 4], makeRng(1)).sort()).toEqual([1, 2, 3, 4]));
});
```

- [ ] **Step 2: FAIL 확인**
- [ ] **Step 3: 구현**

```ts
// src/lib/rng.ts
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// src/quiz/choices.ts
import { shuffle } from '../lib/rng';
const key = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
export function makeChoices(opts: { correct: string; pool: { text: string; near: boolean }[]; rnd: () => number; n?: number }) {
  const n = opts.n ?? 4;
  const seen = new Set([key(opts.correct)]);
  const uniq: { text: string; near: boolean }[] = [];
  for (const p of shuffle(opts.pool, opts.rnd)) { const k = key(p.text); if (!seen.has(k)) { seen.add(k); uniq.push(p); } }
  const near = uniq.filter(p => p.near), far = uniq.filter(p => !p.near);
  const picked = [...near.slice(0, 1), ...shuffle([...near.slice(1), ...far], opts.rnd)].slice(0, n - 1).map(p => p.text);
  const options = shuffle([opts.correct, ...picked], opts.rnd);
  return { options, answerIndex: options.indexOf(opts.correct) };
}
```

- [ ] **Step 4: PASS 확인**
- [ ] **Step 5: Commit** `feat: 4지선다 보기 만들기`

### Task 6: 판 진행(틀린 문항 재출제)

**Files:** Create `src/quiz/session.ts`, `src/quiz/session.test.ts`

**Interfaces:**
- Produces: `type Session = { queue: string[]; done: { ref: string; ok: boolean }[]; combo: number; best: number }`; `startSession(refs: string[]): Session`; `current(s): string | undefined`; `answer(s: Session, ok: boolean, rnd: () => number): Session` — 틀리면 같은 ref를 3~5칸 뒤(남은 길이보다 길면 맨 뒤)에 다시 넣음, 한 판에서 같은 ref 재출제는 최대 2번. `combo`는 연속 정답, `best`는 최대 콤보.

- [ ] **Step 1: 실패하는 테스트**

```ts
import { describe, it, expect } from 'vitest';
import { startSession, answer, current } from './session';
import { makeRng } from '../lib/rng';
describe('session', () => {
  it('맞히면 다음으로, 콤보 증가', () => {
    let s = startSession(['a', 'b']); s = answer(s, true, makeRng(1));
    expect(current(s)).toBe('b'); expect(s.combo).toBe(1);
  });
  it('틀리면 3~5칸 뒤에 다시', () => {
    let s = startSession(['a', 'b', 'c', 'd', 'e', 'f', 'g']); s = answer(s, false, makeRng(1));
    const idx = s.queue.indexOf('a'); expect(idx).toBeGreaterThanOrEqual(3); expect(idx).toBeLessThanOrEqual(5); expect(s.combo).toBe(0);
  });
  it('남은 문항이 적으면 맨 뒤', () => {
    let s = startSession(['a', 'b']); s = answer(s, false, makeRng(1)); expect(s.queue).toEqual(['b', 'a']);
  });
  it('같은 ref는 최대 2번 재출제', () => {
    let s = startSession(['a']); const r = makeRng(1);
    s = answer(s, false, r); s = answer(s, false, r); s = answer(s, false, r);
    expect(current(s)).toBeUndefined(); expect(s.done.length).toBe(3);
  });
});
```

- [ ] **Step 2: FAIL 확인**
- [ ] **Step 3: 구현**

```ts
export type Session = { queue: string[]; done: { ref: string; ok: boolean }[]; combo: number; best: number };
export const startSession = (refs: string[]): Session => ({ queue: refs.slice(), done: [], combo: 0, best: 0 });
export const current = (s: Session) => s.queue[0];
export function answer(s: Session, ok: boolean, rnd: () => number): Session {
  const [ref, ...rest] = s.queue;
  if (ref === undefined) return s;
  const done = [...s.done, { ref, ok }];
  const combo = ok ? s.combo + 1 : 0;
  const queue = rest.slice();
  const retries = done.filter(d => d.ref === ref).length - 1;
  if (!ok && retries < 2) { const gap = 3 + Math.floor(rnd() * 3); queue.splice(Math.min(gap, queue.length), 0, ref); }
  return { queue, done, combo, best: Math.max(s.best, combo) };
}
```

- [ ] **Step 4: PASS 확인**
- [ ] **Step 5: Commit** `feat: 판 진행·틀린 문항 재출제`

### Task 7: 기록 저장 + 호수 상태

**Files:** Create `src/store/progress.ts`, `src/store/progress.test.ts`

**Interfaces:**
- Produces: `type Unit = 'empty' | 'lit' | 'moved' | 'unpaid'`; `type Record_ = { streak: number; last: boolean; seen: number; wrong: number }`; `type Progress = { items: Record<string, Record_>; days: string[] }`; `emptyProgress(): Progress`; `record(p: Progress, ref: string, ok: boolean, today: string): Progress`; `unitState(r?: Record_): Unit` (없음→empty, last=false→unpaid, streak≥2→moved, 그 외 lit); `dayStreak(days: string[], today: string): number`; `load(): Progress`; `save(p: Progress): void`(키 `hapseong.progress.v1`, try/catch); `exportJson(p): string`; `importJson(s: string): Progress`(형식이 틀리면 throw).

- [ ] **Step 1: 실패하는 테스트**

```ts
import { describe, it, expect } from 'vitest';
import { emptyProgress, record, unitState, dayStreak, exportJson, importJson } from './progress';
describe('progress', () => {
  it('호수 상태 전이', () => {
    let p = emptyProgress(); expect(unitState(p.items.d001)).toBe('empty');
    p = record(p, 'd001', true, '2026-12-01'); expect(unitState(p.items.d001)).toBe('lit');
    p = record(p, 'd001', true, '2026-12-01'); expect(unitState(p.items.d001)).toBe('moved');
    p = record(p, 'd001', false, '2026-12-01'); expect(unitState(p.items.d001)).toBe('unpaid');
    expect(p.items.d001.wrong).toBe(1);
  });
  it('하루 연속 기록', () => {
    expect(dayStreak(['2026-11-30', '2026-12-01', '2026-12-02'], '2026-12-02')).toBe(3);
    expect(dayStreak(['2026-11-30', '2026-12-02'], '2026-12-02')).toBe(1);
    expect(dayStreak([], '2026-12-02')).toBe(0);
  });
  it('내보내기/불러오기 왕복', () => {
    const p = record(emptyProgress(), 'b001', true, '2026-12-01');
    expect(importJson(exportJson(p))).toEqual(p);
    expect(() => importJson('{"x":1}')).toThrow();
  });
});
```

- [ ] **Step 2: FAIL 확인**
- [ ] **Step 3: 구현** — 위 인터페이스대로. `record`는 `days`에 today가 없으면 추가(정렬). `dayStreak`는 today부터 하루씩 거꾸로 세며 연속 개수.
- [ ] **Step 4: PASS 확인**
- [ ] **Step 5: Commit** `feat: 기록 저장·호수 상태·연속 기록`

### Task 8: 약물 문제 화면 (1차 배포 목표)

**Files:**
- Create: `src/components/Structure.tsx`, `NameInput.tsx`, `ChoiceList.tsx`, `src/screens/Practice.tsx`, `src/screens/DrugQuestion.tsx`, `src/screens/Result.tsx`
- Modify: `src/App.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: `gradeName`, `makeChoices`, `makeRng`, `startSession/answer/current`, `load/save/record`, `drugs`.
- Produces: `<DrugQuestion drug onDone={(ok: boolean) => void} seed />` — 약물명 입력 + 타겟 4지선다 + 질환 4지선다 → [채점] → 칸별 O/X와 정답(이름·한국어·타겟·질환 원문) 표시 → [다음]. 오타 정답이면 "정답 (철자: alfentanil)". 셋 다 맞아야 ok. `<Practice />`: 범위 선택(전체 / 장 여러 개 선택 / 미납 세대만) + 문항 수(10·20·40) → 판 진행, 상단에 진행 막대·콤보, 끝나면 `<Result />`(점수, 틀린 약 목록, [틀린 것만 다시]).
- 보기 pool: 타겟은 다른 162개 약물의 target, near = 같은 장 또는 같은 targetGroup. 질환도 같은 방식.

- [ ] **Step 1:** Structure — `<img src={import.meta.env.BASE_URL + image} alt="구조">`, 흰 카드 배경(다크 모드에서도 흰 바탕 유지해 그림이 보이게), `object-fit: contain`, 폰 높이 34vh, 태블릿 왼쪽 칸 꽉 채움.
- [ ] **Step 2:** NameInput — 입력 칸 속성(Global Constraints), Enter로 다음 칸 이동.
- [ ] **Step 3:** ChoiceList — 버튼 4개, 채점 후 정답 초록·고른 오답 빨강.
- [ ] **Step 4:** DrugQuestion·Practice·Result 조립. 태블릿은 `grid-template-columns: 1.2fr 1fr`.
- [ ] **Step 5: 확인** — `npm run build && npx vite preview`, 폰 390×844·아이패드 1180×820에서 한 판(5문항) 풀어 보기, 기록이 새로고침 후 남는지.
- [ ] **Step 6: Commit 후 push → Pages 배포 확인** `feat: 약물 문제 풀기 화면`

### Task 9: 기초 구조 데이터

**Files:** Create `data/basics.json`, `data/basic-exams.json`, `scripts/extract-basic-exams.mjs`; Modify `src/data.test.ts`
- Output: `public/structures/basics/b001.svg …`

**Interfaces:**
- 설계서 `Basic` 타입. category는 예비시험 표지 분류(헤테로사이클/아미노산/핵산/유기화합물), 펩타이드 4개는 `category: 'peptide'`(타입에 추가)와 `sequence: 'GAD'`.
- `basic-exams.json`: 예비시험 A·B형 각 162문항, Ⅰ(1~78) mode `basic-name`, Ⅱ(79~160) `basic-draw`, Ⅲ `peptide-draw`. 문항 이름을 basics에 매칭(정답지 이름 기준, 줄바꿈 이어 붙임).

- [ ] **Step 1: 테스트 추가**

```ts
import basics from '../data/basics.json';
import basicExams from '../data/basic-exams.json';
it('기초 164개(화합물 160 + 펩타이드 4), 그림 존재, id 중복 없음', () => {
  expect(basics.length).toBe(164); expect(new Set(basics.map(b => b.id)).size).toBe(164);
  for (const b of basics) expect(fs.existsSync('public/' + b.image), b.image).toBe(true);
});
it('아미노산은 3자리·1자리 코드가 있다', () => { for (const b of basics.filter(b => b.category === 'aminoacid')) { expect(b.code3).toMatch(/^[A-Z][a-z]{2}$/); expect(b.code1).toMatch(/^[A-Z]$/); } });
it('예비시험 A·B 각 162문항, ref 존재', () => { for (const e of basicExams) { expect(e.items.length).toBe(162); for (const it of e.items) expect(basics.some(b => b.id === it.ref), it.ref).toBe(true); } });
```

- [ ] **Step 2: FAIL 확인**
- [ ] **Step 3:** 정답지 이름 160개 + 펩타이드 4개로 `basics.json` 작성(SMILES는 PubChem 표준 구조, 아미노산 L, 당 D, 치환기(Allyl·Benzyl·Amyl·Boc·Cbz 등)는 결합점을 `*`로). 이름 별칭(예: Adrenaline/Epinephrine, Malate/malic acid).
- [ ] **Step 4:** `node scripts/render-smiles.mjs data/basics.json public/structures/basics`, `node scripts/extract-basic-exams.mjs "/mnt/c/Users/lbk28/Downloads"`
- [ ] **Step 5: 그림 검수** — SVG 164개를 한 장 모음(scratchpad)으로 만들어 예비시험 정답지 그림과 나란히 눈으로 대조, 틀린 SMILES 수정. 테스트 PASS.
- [ ] **Step 6: Commit** `feat: 기초 구조 164개 데이터·그림`

### Task 10: 기초 구조 문제 화면 (입력·그리기·고르기)

**Files:** Create `src/components/DrawPad.tsx`, `src/components/StructureChoice.tsx`, `src/screens/BasicQuestion.tsx`; Modify `src/screens/Practice.tsx`, `src/screens/Settings.tsx`

**Interfaces:**
- `<BasicQuestion basic mode: 'basic-name' | 'basic-draw' | 'peptide-draw' drawMode: 'draw' | 'choose' onDone={(ok) => void} seed />`
  - `basic-name`: 구조 → 이름 입력. 아미노산이면 이름/3자리/1자리 세 칸(코드는 대소문자 무시 정확 일치).
  - `basic-draw`/`peptide-draw` + `draw`: 이름 표시 → DrawPad → [정답 보기] → 정답 구조 옆에 표시 → [맞았어요]/[틀렸어요].
  - `+ choose`: 같은 category에서 오답 3개 → 구조 그림 4개 2×2 → 탭 → 채점.
- `DrawPad`: canvas, Pointer Events, `pointerType==='pen'` 입력이 한 번이라도 있으면 이후 `touch` 무시, 굵기는 `pressure`(0이면 0.5) × 3px, [지우기][되돌리기], `touch-action: none`.
- 설정: 그리기 방식 `auto | draw | choose`(auto = tablet이면 draw), localStorage 키 `hapseong.settings.v1`.
- Practice 범위에 기초동 카테고리 4개 + 모드(구조→이름 / 이름→구조) 추가.

- [ ] **Step 1:** DrawPad 구현 후 아이패드 크기 미리보기에서 마우스로 그려지는지 확인.
- [ ] **Step 2:** StructureChoice, BasicQuestion 조립.
- [ ] **Step 3: 확인** — 폰 크기: 고르기 / 아이패드 가로: 그리기로 각 3문항.
- [ ] **Step 4: Commit 후 push** `feat: 기초 구조 문제(입력·그리기·고르기)`

### Task 11: 모의고사

**Files:** Create `src/screens/MockExam.tsx`; Modify `src/App.tsx`

**Interfaces:**
- Consumes: `exams`(drug-exams + basic-exams), DrugQuestion, BasicQuestion, Result, record.
- 시험 목록: 실전형 A·B(80), 장별 1-10·11-20·21-31, 예비시험 A·B(162). [순서대로]/[섞어서]. 진행 중 문항 번호 표시(원본 번호), 재출제 없음(시험처럼 한 번씩). 진행 위치를 `hapseong.exam.v1`에 저장해 중간에 닫아도 이어 풀기. 끝나면 Result(원본 번호 + 틀린 문항, [틀린 것만 다시] → Practice 판으로).

- [ ] **Step 1:** 구현.
- [ ] **Step 2: 확인** — 실전형 A 3문항 풀고 새로고침 → 이어 풀기 확인.
- [ ] **Step 3: Commit 후 push** `feat: 모의고사 7종`

### Task 12: 합성학 아파트 화면

**Files:** Create `src/screens/Apartment.tsx`, `src/screens/Home.tsx`(아파트를 첫 화면으로); Modify `src/styles.css`

**Interfaces:**
- Consumes: `unitState`, `dayStreak`, `load`, drugs·basics.
- 두 동 탭(약물동 31층 / 기초동 5층: 헤테로사이클·아미노산·핵산·유기·펩타이드). 1층이 아래. 각 층: `N층 장제목` + 창문(호수) 버튼. 창 색: empty 회색, lit 노란 불, moved 따뜻한 불 + 작은 ✓, unpaid 빨간 테두리.
- 상단 요약: 입주 n/326, 미납 n, 연속 공부 n일, [미납 세대 방문](= Practice 미납만).
- 층 이름 누르면 그 층만 풀기, 창 누르면 카드(Browse 카드 재사용) 바텀시트.
- 층 전체 moved가 된 순간(Practice에서 돌아올 때 이전 상태와 비교) 그 층 창이 차례로 켜지는 0.6초 애니메이션. `prefers-reduced-motion`이면 생략.
- 폰: 건물 세로 스크롤, 창 5열. 태블릿: 두 동을 나란히.

- [ ] **Step 1:** 구현.
- [ ] **Step 2: 확인** — 몇 문제 풀고 창 색 바뀌는지, 미납 세대 방문 동작.
- [ ] **Step 3: Commit 후 push** `feat: 합성학 아파트 화면`

### Task 13: 찾아보기 + 설정

**Files:** Create `src/screens/Browse.tsx`, `src/screens/Settings.tsx`(Task 10에서 만든 것 확장)

- 찾아보기: 약물(장별) / 기초(카테고리별) 카드 목록, 검색(이름·한국어·타겟), 약물 카드 = 구조·이름·한국어·타겟·질환·구조 분류. 위에 접을 수 있는 "이름 어미 표"(암기 가이드 1장 50개를 `data/stems.json`으로 수동 입력: `{stem, meaning, examples}`).
- 설정: 그리기 방식, 기록 내보내기(JSON 다운로드)/불러오기(파일 선택), 기록 초기화(확인 창).

- [ ] **Step 1:** 구현. **Step 2:** 확인. **Step 3: Commit 후 push** `feat: 찾아보기·설정`

### Task 14: 최종 확인

**Files:** Create `scripts/screens.mjs`(Playwright)

- [ ] **Step 1:** `npm i -D playwright@1.50.1 && npx playwright install chromium`
- [ ] **Step 2:** 폰 390×844, 아이패드 1180×820에서 아파트·문제·모의고사·찾아보기 캡처 → scratchpad, 눈으로 확인(가로 스크롤 없음, 글자 잘림 없음).
- [ ] **Step 3:** `npm test -- --run` 전체 PASS, `npm run build` 성공, 배포 주소에서 오프라인(비행기 모드) 새로고침 확인 방법을 사용자에게 안내.
- [ ] **Step 4: Commit 후 push** `chore: 화면 캡처 스크립트`
