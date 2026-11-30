import type { Basic, Drug } from '../types';
import { CATEGORY_LABEL } from '../data';
import { Structure } from './Structure';

export function DrugCard({ d }: { d: Drug }) {
  return (
    <article className="card item-card">
      <header className="item-head">
        <div><h3 className="item-name">{d.name}</h3><div className="muted">{d.nameKo}</div></div>
        <span className="tag">{d.chapter}장</span>
      </header>
      <Structure image={d.image} size="small" />
      <dl className="item-dl">
        <dt>약물타겟</dt><dd>{d.target}</dd>
        <dt>질환</dt><dd>{d.disease || '—'}</dd>
        {d.structClass && <><dt>구조 분류</dt><dd>{d.structClass}</dd></>}
        {d.aliases.filter(a => /^[a-z]/i.test(a) && !d.name.includes(a)).length > 0 && <><dt>다른 표기</dt><dd>{d.aliases.filter(a => /^[a-z]/i.test(a) && !d.name.includes(a)).join(', ')}</dd></>}
      </dl>
      {d.redrawn && <p className="muted item-note">원본 그림이 잘려 있어 다시 그린 구조</p>}
    </article>
  );
}

export function BasicCard({ b }: { b: Basic }) {
  return (
    <article className="card item-card">
      <header className="item-head">
        <div><h3 className="item-name">{b.name}</h3><div className="muted">{b.answer !== b.name ? b.answer : ''}</div></div>
        <span className="tag">{CATEGORY_LABEL[b.category]}</span>
      </header>
      <Structure image={b.image} size="small" />
      {(b.code3 || b.aliases.length > 0) && (
        <dl className="item-dl">
          {b.code3 && <><dt>코드</dt><dd>{b.code3} · {b.code1}</dd></>}
          {b.aliases.length > 0 && <><dt>다른 이름</dt><dd>{b.aliases.join(', ')}</dd></>}
        </dl>
      )}
    </article>
  );
}
