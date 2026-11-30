import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import drugs from '../data/drugs.json';
import key from '../data/answer-key.json';
import drugExams from '../data/drug-exams.json';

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
