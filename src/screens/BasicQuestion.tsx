import { useMemo, useRef, useState } from 'react';
import type { Basic } from '../types';
import { basicAnswers, basicById, basics, CATEGORY_LABEL } from '../data';
import { gradeName } from '../grade/name';
import { makeChoices } from '../quiz/choices';
import { makeRng } from '../lib/rng';
import { mostSimilar } from '../quiz/similar';
import { Structure } from '../components/Structure';
import { NameInput } from '../components/NameInput';
import { DrawPad } from '../components/DrawPad';
import { StructureChoice } from '../components/StructureChoice';
import { useLayout } from '../hooks/useLayout';
import { loadSettings } from '../store/settings';

export type BasicMode = 'basic-name' | 'basic-draw' | 'peptide-draw';
type Props = { basic: Basic; mode: BasicMode; prompt?: string; seed: number; no?: number; onDone: (ok: boolean) => void };

export function defaultPrompt(b: Basic) {
  return b.category === 'peptide' ? `NH2-${b.sequence}-CO2H` : b.name;
}

export function BasicQuestion(props: Props) {
  return props.mode === 'basic-name' ? <NameQuestion {...props} /> : <DrawQuestion {...props} />;
}

function NameQuestion({ basic, seed: _seed, no, onDone }: Props) {
  const layout = useLayout();
  const fit = layout === 'phone' ? ' question-fit' : '';
  const isAA = basic.category === 'aminoacid';
  const [name, setName] = useState('');
  const [c3, setC3] = useState('');
  const [c1, setC1] = useState('');
  const [res, setRes] = useState<{ name: ReturnType<typeof gradeName>; c3: boolean; c1: boolean; ok: boolean } | null>(null);
  const r3 = useRef<HTMLInputElement>(null), r1 = useRef<HTMLInputElement>(null), nextRef = useRef<HTMLButtonElement>(null);

  function submit() {
    const n = gradeName(name, basicAnswers(basic));
    const ok3 = !isAA || c3.trim().toLowerCase() === basic.code3!.toLowerCase();
    const ok1 = !isAA || c1.trim().toUpperCase() === basic.code1;
    setRes({ name: n, c3: ok3, c1: ok1, ok: n.ok && ok3 && ok1 });
    setTimeout(() => nextRef.current?.focus(), 0);
  }
  const st = (v?: boolean) => (v === undefined ? 'none' : v ? 'ok' : 'bad');
  return (
    <div className={`question question-${layout}${fit}`}>
      <div className="question-figure">
        {no !== undefined && <div className="qno">{no}</div>}
        <Structure image={basic.image} />
        {res && <div className="chapter-tag">{CATEGORY_LABEL[basic.category]}</div>}
      </div>
      <form className="question-form" onSubmit={e => { e.preventDefault(); if (res) onDone(res.ok); else submit(); }}>
        <p className="q-instruction">구조를 보고 이름을 쓰세요{isAA ? ' (3자리·1자리 코드도)' : ''}</p>
        <NameInput label="이름" value={name} onChange={setName} disabled={!!res} state={st(res?.name.ok)} placeholder="영어 이름" onEnter={() => (res ? onDone(res.ok) : isAA ? r3.current?.focus() : submit())} />
        {isAA && (
          <div className="code-row">
            <NameInput ref={r3} short label="3자리" value={c3} onChange={setC3} disabled={!!res} state={st(res?.c3)} placeholder="예: Gly" onEnter={() => r1.current?.focus()} />
            <NameInput ref={r1} short label="1자리" value={c1} onChange={setC1} disabled={!!res} state={st(res?.c1)} placeholder="예: G" onEnter={() => (res ? onDone(res.ok) : submit())} />
          </div>
        )}
        {res && (
          <div className={`answer-line ${res.ok ? 'ok' : 'bad'}`}>
            {res.ok ? (res.name.exact ? '정답' : `정답 (철자 확인: ${res.name.matched})`) : '오답'} <b>{basic.answer}</b>
          </div>
        )}
        <div className="form-actions">
          {res
            ? <button ref={nextRef} type="submit" className={`btn btn-block ${res.ok ? 'btn-ok' : 'btn-primary'}`}>{res.ok ? '정답! 다음 →' : '다음 →'}</button>
            : <button type="submit" className="btn btn-primary btn-block">채점</button>}
        </div>
      </form>
    </div>
  );
}

function DrawQuestion({ basic, prompt, seed, no, onDone }: Props) {
  const layout = useLayout();
  const setting = loadSettings().drawMode;
  const how = setting === 'auto' ? (layout === 'tablet' ? 'draw' : 'choose') : setting;
  const text = prompt ?? defaultPrompt(basic);
  const choice = useMemo(() => {
    // 같은 층에서 구조식이 비슷한 8개 중 3개
    const pool = mostSimilar(basic, basics.filter(b => b.category === basic.category), 8).map(b => ({ text: b.id, near: true }));
    const c = makeChoices({ correct: basic.id, pool, rnd: makeRng(seed) });
    return { options: c.options.map(id => basicById(id)!), answerIndex: c.answerIndex };
  }, [basic, seed]);
  const [picked, setPicked] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);

  const header = (
    <div className="draw-prompt">
      {no !== undefined && <span className="qno-inline">{no}</span>}
      <span className="draw-prompt-text">{text}</span>
      <span className="muted draw-prompt-sub">{basic.category === 'peptide' ? 'N-말단부터 쓴 펩타이드의 구조' : '구조를 그리세요'}</span>
    </div>
  );

  if (how === 'choose') {
    const graded = revealed;
    const ok = picked === choice.answerIndex;
    return (
      <div className="question question-phone">
        {header}
        <StructureChoice options={choice.options} picked={picked} onPick={setPicked} answerIndex={graded ? choice.answerIndex : undefined} />
        {graded && <div className={`answer-line ${ok ? 'ok' : 'bad'}`}>{ok ? '정답' : '오답'} <b>{basic.answer}</b></div>}
        <div className="form-actions">
          {graded
            ? <button className={`btn btn-block ${ok ? 'btn-ok' : 'btn-primary'}`} onClick={() => onDone(ok)}>{ok ? '정답! 다음 →' : '다음 →'}</button>
            : <button className="btn btn-primary btn-block" disabled={picked === null} onClick={() => setRevealed(true)}>채점</button>}
        </div>
      </div>
    );
  }

  return (
    <div className={`question question-draw question-${layout}`}>
      <div className="question-figure">
        {header}
        <DrawPad height={layout === 'tablet' ? 'calc(100dvh - 230px)' : '52vh'} />
      </div>
      <div className="question-form">
        {revealed ? (
          <>
            <p className="field-label">정답 · {basic.answer}</p>
            <Structure image={basic.image} />
            <p className="q-instruction">내 그림이 맞았나요?</p>
            <div className="selfgrade">
              <button className="btn btn-ok" onClick={() => onDone(true)}>⭕ 맞았어요</button>
              <button className="btn btn-bad" onClick={() => onDone(false)}>❌ 틀렸어요</button>
            </div>
          </>
        ) : (
          <div className="form-actions">
            <button className="btn btn-primary btn-block" onClick={() => setRevealed(true)}>정답 보기</button>
          </div>
        )}
      </div>
    </div>
  );
}
