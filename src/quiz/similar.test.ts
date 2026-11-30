import { describe, it, expect } from 'vitest';
import { similarity, mostSimilar } from './similar';

describe('similarity', () => {
  it('같으면 1, 비슷한 산끼리가 고리보다 가깝다', () => {
    expect(similarity('OC(=O)CC(=O)O', 'OC(=O)CC(=O)O')).toBe(1);
    expect(similarity('OC(=O)CC(=O)O', 'OC(=O)CCC(=O)O')).toBeGreaterThan(similarity('OC(=O)CC(=O)O', 'c1ccncc1'));
  });
  it('mostSimilar는 자기 자신을 빼고 n개', () => {
    const pool = [{ id: 'a', smiles: 'OC(=O)CC(=O)O' }, { id: 'b', smiles: 'OC(=O)CCC(=O)O' }, { id: 'c', smiles: 'c1ccncc1' }, { id: 'd', smiles: 'OC(=O)CCCC(=O)O' }];
    const r = mostSimilar(pool[0], pool, 2).map(x => x.id);
    expect(r).toHaveLength(2);
    expect(r).not.toContain('a');
    expect(r).not.toContain('c');
  });
});
