export type DrawMode = 'auto' | 'draw' | 'choose';
export type Settings = { drawMode: DrawMode };
const KEY = 'hapseong.settings.v1';
const DEFAULT: Settings = { drawMode: 'auto' };

export function loadSettings(): Settings {
  try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return DEFAULT; }
}
export function saveSettings(s: Settings) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 무시 */ }
}
