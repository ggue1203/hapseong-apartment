/** SMILES 글자 2-gram 겹침으로 비슷한 구조를 고른다(보기 만들기용 간이 유사도) */
function grams(s: string): Set<string> {
  const t = s.replace(/\[|\]|@|\/|\\|\|.*$/g, '').replace(/[0-9]/g, '#');
  const g = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) g.add(t.slice(i, i + 2));
  return g;
}

export function similarity(a: string, b: string): number {
  const A = grams(a), B = grams(b);
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter || 1);
}

/** target과 가장 비슷한 n개 (자기 자신 제외) */
export function mostSimilar<T extends { id: string; smiles: string }>(target: T, pool: T[], n: number): T[] {
  return pool
    .filter(p => p.id !== target.id)
    .map(p => ({ p, s: similarity(target.smiles, p.smiles) }))
    .sort((x, y) => y.s - x.s)
    .slice(0, n)
    .map(x => x.p);
}
