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
  it('보기가 모자라면 있는 만큼만', () => {
    const r = makeChoices({ correct: 'A', pool: [{ text: 'B', near: false }], rnd: makeRng(1) });
    expect(r.options.sort()).toEqual(['A', 'B']);
  });
  it('shuffle은 원소를 보존', () => expect(shuffle([1, 2, 3, 4], makeRng(1)).sort()).toEqual([1, 2, 3, 4]));
});
