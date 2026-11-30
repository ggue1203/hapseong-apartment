import { useMemo, useState } from 'react';
import { basics, CATEGORIES, CATEGORY_LABEL, chapters, drugById, drugs } from '../data';
import stems from '../../data/stems.json';
import { normalizeName } from '../grade/name';
import { BasicCard, DrugCard } from '../components/ItemCard';

export function Browse() {
  const [dong, setDong] = useState<'drug' | 'basic'>('drug');
  const [q, setQ] = useState('');
  const [showStems, setShowStems] = useState(false);
  const nq = normalizeName(q);
  const match = (...xs: string[]) => !nq || xs.some(x => normalizeName(x).includes(nq));

  const drugGroups = useMemo(() => chapters.map(c => ({ ...c, items: c.ids.map(id => drugById(id)!).filter(d => match(d.name, d.nameKo, d.target, d.disease, d.structClass ?? '', ...d.aliases)) })).filter(c => c.items.length), [nq]);
  const basicGroups = useMemo(() => CATEGORIES.map(c => ({ c, items: basics.filter(b => b.category === c && match(b.name, b.answer, b.code3 ?? '', ...b.aliases)) })).filter(g => g.items.length), [nq]);

  return (
    <div className="page">
      <h1 className="page-title">찾아보기</h1>
      <div className="seg" role="tablist">
        <button role="tab" aria-selected={dong === 'drug'} className={`seg-item${dong === 'drug' ? ' on' : ''}`} onClick={() => setDong('drug')}>💊 약물 {drugs.length}</button>
        <button role="tab" aria-selected={dong === 'basic'} className={`seg-item${dong === 'basic' ? ' on' : ''}`} onClick={() => setDong('basic')}>🧪 기초 구조 {basics.length}</button>
      </div>
      <label className="field search">
        <span className="field-label">검색</span>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder={dong === 'drug' ? '이름·한국어·타겟·질환' : '이름·코드'} autoCapitalize="off" autoCorrect="off" spellCheck={false} type="search" />
      </label>
      {dong === 'drug' && (
        <section className="card stems">
          <button className="stems-toggle" onClick={() => setShowStems(!showStems)} aria-expanded={showStems}>
            <b>이름 어미(stem) 표 {stems.length}개</b><span className="muted">{showStems ? '접기 ▲' : '펼치기 ▼'}</span>
          </button>
          {showStems && (
            <table className="stems-table">
              <thead><tr><th>어미</th><th>뜻 (타겟·계열)</th><th>자료 속 약물</th></tr></thead>
              <tbody>{stems.filter(s => match(s.stem, s.meaning, s.examples)).map(s => <tr key={s.stem}><td className="stem-cell">{s.stem.split(' / ').map(x => <b key={x}>{x}</b>)}</td><td>{s.meaning}</td><td className="muted">{s.examples}</td></tr>)}</tbody>
            </table>
          )}
        </section>
      )}
      {dong === 'drug'
        ? drugGroups.map(c => (
          <section key={c.no} className="browse-group">
            <h2 className="browse-h">{c.no}장 {c.title}</h2>
            <div className="card-grid">{c.items.map(d => <DrugCard key={d.id} d={d} />)}</div>
          </section>
        ))
        : basicGroups.map(g => (
          <section key={g.c} className="browse-group">
            <h2 className="browse-h">{CATEGORY_LABEL[g.c]}</h2>
            <div className="card-grid">{g.items.map(b => <BasicCard key={b.id} b={b} />)}</div>
          </section>
        ))}
      {(dong === 'drug' ? drugGroups : basicGroups).length === 0 && <p className="muted">찾는 항목이 없어요.</p>}
    </div>
  );
}
