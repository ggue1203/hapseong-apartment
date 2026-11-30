import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import drugs from '../data/drugs.json';
import key from '../data/answer-key.json';
import drugExams from '../data/drug-exams.json';
import redrawn from '../data/redrawn.json';

const norm = (s: string) => s.replace(/\s+/g, '');

describe('drugs.json', () => {
  it('162개, id 중복 없음, 31개 장', () => {
    expect(drugs.length).toBe(162);
    expect(new Set(drugs.map(d => d.id)).size).toBe(162);
    expect(new Set(drugs.map(d => d.chapter)).size).toBe(31);
  });
  it('그림 파일이 모두 있다', () => {
    for (const d of drugs) expect(fs.existsSync('public/' + d.image), d.image).toBe(true);
  });
  it('이름·한국어·타겟은 비어 있지 않다', () => {
    for (const d of drugs) { expect(d.name, d.id).not.toBe(''); expect(d.nameKo, d.id).toMatch(/[가-힣]/); expect(d.target, d.id).not.toBe(''); }
  });
  it('실전형·장별 정답표와 타겟·질환 글자가 같다', () => {
    for (const k of key) {
      const d = drugs.find(x => x.id === k.id)!;
      expect(norm(d.target), `${k.exam} ${k.no}`).toBe(norm(k.target));
      expect(norm(d.disease), `${k.exam} ${k.no}`).toBe(norm(k.disease));
    }
  });
});

describe('redrawn.json', () => {
  it('새로 그린 약물은 svg를 쓰고 이름이 맞다', () => {
    for (const r of redrawn) {
      const d = drugs.find(x => x.id === r.id)!;
      expect(d.redrawn, r.id).toBe(true);
      expect(d.image).toMatch(/\.svg$/);
      expect(d.name.toLowerCase()).toContain(r.name.toLowerCase());
    }
    expect(drugs.filter(d => d.redrawn).length).toBe(redrawn.length);
  });
  it("별칭에 'prodrug'가 없다", () => {
    for (const d of drugs) expect(d.aliases.map(a => a.toLowerCase()), d.name).not.toContain('prodrug');
  });
});

describe('drug-exams.json', () => {
  it('문항 ref가 모두 존재', () => {
    for (const e of drugExams) for (const it of e.items) expect(drugs.some(d => d.id === it.ref), it.ref).toBe(true);
  });
  it('실전형 A·B 각 80문항, 둘이 겹치지 않음', () => {
    const a = drugExams.find(e => e.id === 'drug-A')!.items.map(i => i.ref);
    const b = drugExams.find(e => e.id === 'drug-B')!.items.map(i => i.ref);
    expect(a.length).toBe(80); expect(b.length).toBe(80);
    expect(a.filter(x => b.includes(x))).toEqual([]);
  });
});

import basics from '../data/basics.json';
import basicExams from '../data/basic-exams.json';

describe('basics.json', () => {
  it('164개(화합물 160 + 펩타이드 4), id 중복 없음, 그림 존재', () => {
    expect(basics.length).toBe(164);
    expect(new Set(basics.map(b => b.id)).size).toBe(164);
    expect(basics.filter(b => b.category === 'peptide').length).toBe(4);
    for (const b of basics) expect(fs.existsSync('public/' + b.image), b.image).toBe(true);
  });
  it('아미노산 20개, 3자리·1자리 코드가 있다', () => {
    const aa = basics.filter(b => b.category === 'aminoacid');
    expect(aa.length).toBe(20);
    for (const b of aa) { expect(b.code3, b.name).toMatch(/^[A-Z][a-z]{2}$/); expect(b.code1, b.name).toMatch(/^[A-Z]$/); }
    expect(new Set(aa.map(b => b.code1)).size).toBe(20);
  });
  it('예비시험 A·B 각 162문항, ref 존재, Ⅰ부 78문항은 구조→이름', () => {
    for (const e of basicExams) {
      expect(e.items.length).toBe(162);
      for (const it of e.items) expect(basics.some(b => b.id === it.ref), `${e.id} ${it.no}`).toBe(true);
      expect(e.items.filter(i => i.mode === 'basic-name').length).toBe(78);
      expect(e.items.filter(i => i.mode === 'peptide-draw').length).toBe(2);
    }
  });
  it('Ⅱ부 문항에는 질문 글이 있다', () => {
    for (const e of basicExams) for (const it of e.items.filter(i => i.mode !== 'basic-name')) expect((it as { prompt?: string }).prompt, `${e.id} ${it.no}`).toBeTruthy();
  });
});
