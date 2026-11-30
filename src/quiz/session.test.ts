import { describe, it, expect } from 'vitest';
import { startSession, answer, current } from './session';
import { makeRng } from '../lib/rng';

describe('session', () => {
  it('맞히면 다음으로, 콤보 증가', () => {
    let s = startSession(['a', 'b']);
    s = answer(s, true, makeRng(1));
    expect(current(s)).toBe('b');
    expect(s.combo).toBe(1);
    expect(s.best).toBe(1);
  });
  it('틀리면 3~5칸 뒤에 다시', () => {
    for (let seed = 1; seed < 20; seed++) {
      let s = startSession(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
      s = answer(s, false, makeRng(seed));
      const idx = s.queue.indexOf('a');
      expect(idx).toBeGreaterThanOrEqual(3);
      expect(idx).toBeLessThanOrEqual(5);
      expect(s.combo).toBe(0);
    }
  });
  it('남은 문항이 적으면 맨 뒤', () => {
    let s = startSession(['a', 'b']);
    s = answer(s, false, makeRng(1));
    expect(s.queue).toEqual(['b', 'a']);
  });
  it('같은 ref는 최대 2번 재출제', () => {
    let s = startSession(['a']);
    const r = makeRng(1);
    s = answer(s, false, r); s = answer(s, false, r); s = answer(s, false, r);
    expect(current(s)).toBeUndefined();
    expect(s.done.length).toBe(3);
  });
  it('total은 처음 문항 수', () => expect(startSession(['a', 'b', 'c']).total).toBe(3));
});
