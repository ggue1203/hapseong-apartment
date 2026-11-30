import { describe, it, expect } from 'vitest';
import { emptyProgress, record, unitState, dayStreak, exportJson, importJson } from './progress';

describe('progress', () => {
  it('호수 상태 전이', () => {
    let p = emptyProgress();
    expect(unitState(p.items.d001)).toBe('empty');
    p = record(p, 'd001', true, '2026-12-01');
    expect(unitState(p.items.d001)).toBe('lit');
    p = record(p, 'd001', true, '2026-12-01');
    expect(unitState(p.items.d001)).toBe('moved');
    p = record(p, 'd001', false, '2026-12-01');
    expect(unitState(p.items.d001)).toBe('unpaid');
    expect(p.items.d001.wrong).toBe(1);
    expect(p.items.d001.seen).toBe(3);
  });
  it('원본을 바꾸지 않음', () => {
    const p = emptyProgress();
    record(p, 'd001', true, '2026-12-01');
    expect(p.items.d001).toBeUndefined();
  });
  it('공부한 날 기록', () => {
    let p = record(emptyProgress(), 'a', true, '2026-12-02');
    p = record(p, 'a', true, '2026-12-01');
    p = record(p, 'a', true, '2026-12-02');
    expect(p.days).toEqual(['2026-12-01', '2026-12-02']);
  });
  it('하루 연속 기록', () => {
    expect(dayStreak(['2026-11-30', '2026-12-01', '2026-12-02'], '2026-12-02')).toBe(3);
    expect(dayStreak(['2026-11-30', '2026-12-02'], '2026-12-02')).toBe(1);
    expect(dayStreak(['2026-11-30', '2026-12-01'], '2026-12-02')).toBe(2);
    expect(dayStreak([], '2026-12-02')).toBe(0);
  });
  it('내보내기/불러오기 왕복', () => {
    const p = record(emptyProgress(), 'b001', true, '2026-12-01');
    expect(importJson(exportJson(p))).toEqual(p);
    expect(() => importJson('{"x":1}')).toThrow();
    expect(() => importJson('nope')).toThrow();
  });
});
