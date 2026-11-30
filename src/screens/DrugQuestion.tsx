import { useMemo, useRef, useState } from 'react';
import type { Drug } from '../types';
import { drugAnswers, drugPool } from '../data';
import { gradeName, type NameGrade } from '../grade/name';
import { makeChoices } from '../quiz/choices';
import { makeRng } from '../lib/rng';
import { Structure } from '../components/Structure';
import { NameInput } from '../components/NameInput';
import { ChoiceList } from '../components/ChoiceList';
import { useLayout } from '../hooks/useLayout';

type Props = { drug: Drug; seed: number; no?: number; onDone: (ok: boolean) => void };

export function DrugQuestion({ drug, seed, no, onDone }: Props) {
  const layout = useLayout();
  const choices = useMemo(() => {
    const rnd = makeRng(seed);
    return {
      target: makeChoices({ correct: drug.target, pool: drugPool(drug, 'target'), rnd }),
      disease: drug.disease ? makeChoices({ correct: drug.disease, pool: drugPool(drug, 'disease'), rnd }) : null,
    };
  }, [drug, seed]);

  const [name, setName] = useState('');
  const [target, setTarget] = useState<number | null>(null);
  const [disease, setDisease] = useState<number | null>(null);
  const [result, setResult] = useState<{ name: NameGrade; target: boolean; disease: boolean; ok: boolean } | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phone = layout === 'phone';

  function submit() {
    const n = gradeName(name, drugAnswers(drug));
    const t = target === choices.target.answerIndex;
    const d = choices.disease ? disease === choices.disease.answerIndex : true;
    setResult({ name: n, target: t, disease: d, ok: n.ok && t && d });
    setTimeout(() => nextRef.current?.focus(), 0);
  }

  const st = (ok: boolean | undefined) => (ok === undefined ? 'none' : ok ? 'ok' : 'bad');

  return (
    <div className={`question question-${layout}${phone ? ' question-fit' : ''}`}>
      <div className="question-figure">
        {no !== undefined && <div className="qno">{no}</div>}
        <Structure image={drug.image} />
        {result && <div className="chapter-tag">{drug.chapter}장 {drug.chapterTitle}</div>}
      </div>
      <form className="question-form" onSubmit={e => { e.preventDefault(); if (result) onDone(result.ok); else submit(); }}>
        {phone && result ? (
          <div className={`name-result ${result.name.ok ? 'ok' : 'bad'}`} role="status">
            <span className="name-result-mine">{result.name.ok ? (result.name.exact ? '⭕ 정답' : `⭕ 정답 (철자: ${result.name.matched})`) : `❌ 내 답: ${name.trim() || '(빈칸)'}`}</span>
            <span className="name-result-answer"><b>{drug.name}</b> {drug.nameKo}</span>
          </div>
        ) : (
        <NameInput
          ref={nameRef}
          enterHint="done"
          label="약물명"
          value={name}
          onChange={setName}
          disabled={!!result}
          state={st(result?.name.ok)}
          placeholder={phone ? '약물명 (영어 또는 한국어 발음)' : '영어 또는 한국어 발음'}
          hideLabel={phone}
          onEnter={() => (result ? onDone(result.ok) : nameRef.current?.blur())}
        />
        )}
        {result && !phone && (
          <div className={`answer-line ${result.name.ok ? 'ok' : 'bad'}`}>
            {result.name.ok ? (result.name.exact ? '정답' : `정답 (철자 확인: ${result.name.matched})`) : '오답'}
            <b> {drug.name}</b> <span className="muted">{drug.nameKo}</span>
            {drug.aliases.some(a => /^[a-z]/i.test(a) && !drug.name.includes(a)) && (
              <span className="muted"> · 일반 표기 {drug.aliases.filter(a => /^[a-z]/i.test(a) && !drug.name.includes(a)).join(', ')}</span>
            )}
          </div>
        )}
        <ChoiceList label="약물타겟" options={choices.target.options} picked={target} onPick={setTarget} answerIndex={result ? choices.target.answerIndex : undefined} grid={phone} />
        {choices.disease && (
          <ChoiceList label="질환" options={choices.disease.options} picked={disease} onPick={setDisease} answerIndex={result ? choices.disease.answerIndex : undefined} grid={phone} />
        )}
        <div className="form-actions">
          {result ? (
            <button ref={nextRef} type="submit" className={`btn btn-block ${result.ok ? 'btn-ok' : 'btn-primary'}`}>
              {result.ok ? '정답! 다음 →' : '다음 →'}
            </button>
          ) : (
            <button type="submit" className="btn btn-primary btn-block">채점</button>
          )}
        </div>
      </form>
    </div>
  );
}
