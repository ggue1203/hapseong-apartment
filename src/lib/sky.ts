/** 입주율(0~1)에 따라 새벽 → 맑은 아침으로 밝아지는 하늘 */

export type Sky = {
  /** 하늘 위·가운데·아래(지평선) 색 */
  top: string;
  mid: string;
  bottom: string;
  /** 별 보임 정도 0~1 */
  stars: number;
  /** 해 높이 0(안 뜸)~1(가장 높이) */
  sun: number;
  phase: '새벽' | '여명' | '해돋이' | '맑은 아침';
};

type Key = { at: number; top: string; mid: string; bottom: string };

const KEYS: Key[] = [
  { at: 0, top: '#0b1430', mid: '#1b2550', bottom: '#33406e' },
  { at: 0.3, top: '#262d66', mid: '#6a5d9c', bottom: '#e49a9f' },
  { at: 0.55, top: '#5d86cf', mid: '#a7b8e6', bottom: '#ffd0a6' },
  { at: 0.8, top: '#5fb0ea', mid: '#a6d6f4', bottom: '#e6f4fb' },
  { at: 1, top: '#6cbcf0', mid: '#8fd0f6', bottom: '#eaf7fd' },
];

const clamp01 = (x: number) => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0);

export function mixHex(a: string, b: string, t: number): string {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map(i => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0')).join('');
}

export function skyFor(rate: number): Sky {
  const r = clamp01(rate);
  let i = 0;
  while (i < KEYS.length - 2 && r > KEYS[i + 1].at) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = (r - a.at) / (b.at - a.at);
  return {
    top: mixHex(a.top, b.top, t),
    mid: mixHex(a.mid, b.mid, t),
    bottom: mixHex(a.bottom, b.bottom, t),
    stars: clamp01(1 - r / 0.45),
    sun: clamp01((r - 0.4) / 0.6),
    phase: r < 0.25 ? '새벽' : r < 0.5 ? '여명' : r < 0.75 ? '해돋이' : '맑은 아침',
  };
}
