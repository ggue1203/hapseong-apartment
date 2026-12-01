import { describe, expect, it } from 'vitest';
import { mixHex, skyFor } from './sky';

describe('mixHex', () => {
  it('두 색 사이를 비율대로 섞는다', () => {
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
  });
});

describe('skyFor', () => {
  it('입주 0%는 새벽: 별이 보이고 해는 아직 안 떴다', () => {
    const s = skyFor(0);
    expect(s.phase).toBe('새벽');
    expect(s.stars).toBe(1);
    expect(s.sun).toBe(0);
  });

  it('입주율이 오를수록 하늘 위쪽이 밝아진다', () => {
    const lum = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
    const steps = [0, 0.25, 0.5, 0.75, 1].map(r => lum(skyFor(r).top));
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]);
  });

  it('단계 이름은 새벽 → 여명 → 해돋이 → 맑은 아침', () => {
    expect(skyFor(0.1).phase).toBe('새벽');
    expect(skyFor(0.3).phase).toBe('여명');
    expect(skyFor(0.6).phase).toBe('해돋이');
    expect(skyFor(0.9).phase).toBe('맑은 아침');
  });

  it('입주 100%면 별은 사라지고 해가 끝까지 뜬다', () => {
    const s = skyFor(1);
    expect(s.stars).toBe(0);
    expect(s.sun).toBe(1);
  });

  it('범위를 벗어난 값은 0~1로 자른다', () => {
    expect(skyFor(-1)).toEqual(skyFor(0));
    expect(skyFor(2)).toEqual(skyFor(1));
    expect(skyFor(Number.NaN)).toEqual(skyFor(0));
  });
});
