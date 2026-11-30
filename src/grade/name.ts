const GREEK: Record<string, string> = { 'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta' };

/** 비교용 정규화: 소문자, 그리스 문자 → 영어, 공백·기호 제거 */
export function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .replace(/[αβγδ]/g, c => GREEK[c])
    .replace(/[\s\-–—,()[\]'"’‘`·.]/g, '');
}

/** 정답 길이에 따라 허용하는 오타 글자 수 */
export function allowedDistance(len: number): number {
  return len <= 6 ? 0 : len <= 10 ? 1 : 2;
}

function lev(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return dp[b.length];
}

export type NameGrade = { ok: boolean; exact: boolean; matched?: string };

export function gradeName(input: string, answers: string[]): NameGrade {
  const x = normalizeName(input);
  if (!x) return { ok: false, exact: false };
  let best: { d: number; a: string } | null = null;
  for (const a of answers) {
    const n = normalizeName(a);
    if (!n) continue;
    if (n === x) return { ok: true, exact: true, matched: a };
    const d = lev(x, n);
    if (d <= allowedDistance(n.length) && (!best || d < best.d)) best = { d, a };
  }
  return best ? { ok: true, exact: false, matched: best.a } : { ok: false, exact: false };
}
