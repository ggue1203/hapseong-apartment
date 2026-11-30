import { useState } from 'react';
import { exams } from '../data';
import type { Exam, ExamItem } from '../types';
import { makeRng, randomSeed, shuffle } from '../lib/rng';
import { progressStore } from '../store/useProgress';
import { go } from '../nav';
import { Question, entryKey } from './Question';
import { Result } from './Result';
import { usePlaying } from '../hooks/usePlaying';

type Run = { examId: string; title: string; items: ExamItem[]; pos: number; results: { no: number; entry: string; ok: boolean }[]; seed: number };
const KEY = 'hapseong.exam.v1';

function loadRun(): Run | null {
  try { const s = localStorage.getItem(KEY); return s ? (JSON.parse(s) as Run) : null; } catch { return null; }
}
function saveRun(r: Run | null) {
  try { if (r) localStorage.setItem(KEY, JSON.stringify(r)); else localStorage.removeItem(KEY); } catch { /* 무시 */ }
}

const GROUPS: { label: string; ids: string[]; note: string }[] = [
  { label: '약물 실전형', ids: ['drug-A', 'drug-B'], note: '구조 → 약물명·타겟·질환 · A·B형 합치면 160개 전체' },
  { label: '약물 장별', ids: ['drug-ch01', 'drug-ch11', 'drug-ch21'], note: '장 순서대로 묶은 시험' },
  { label: '구조암기 예비시험', ids: ['basic-A', 'basic-B'], note: 'Ⅰ 구조→이름 78 · Ⅱ 이름→구조 82 · Ⅲ 펩타이드 2' },
];

export function MockExam() {
  const [run, setRunState] = useState<Run | null>(null);
  const [finished, setFinished] = useState<Run | null>(null);
  const setRun = (r: Run | null) => { setRunState(r); saveRun(r); };
  usePlaying(!!run);

  function start(exam: Exam, mixed: boolean) {
    const seed = randomSeed();
    setFinished(null);
    setRun({ examId: exam.id, title: exam.title + (mixed ? ' · 섞어서' : ''), items: mixed ? shuffle(exam.items, makeRng(seed)) : exam.items, pos: 0, results: [], seed });
  }

  if (finished) {
    const wrong = finished.results.filter(r => !r.ok);
    return (
      <Result
        title={finished.title}
        total={finished.results.length}
        correct={finished.results.length - wrong.length}
        wrong={wrong.map(w => ({ entry: w.entry, no: w.no }))}
        onRetryWrong={() => {
          const items = finished.items.filter(it => wrong.some(w => w.no === it.no));
          setFinished(null);
          setRun({ ...finished, title: finished.title.replace(/ · 틀린 것$/, '') + ' · 틀린 것', items, pos: 0, results: [], seed: randomSeed() });
        }}
        onAgain={() => { setFinished(null); }}
        onHome={() => { setFinished(null); go('apartment'); }}
      />
    );
  }

  if (run) {
    const it = run.items[run.pos];
    const entry = entryKey(it.ref, it.mode);
    return (
      <div className="play">
        <div className="play-bar">
          <button className="btn-link" onClick={() => { if (confirm('그만두면 지금까지 푼 기록만 남아요. 그만둘까요?')) setRun(null); }} aria-label="그만두기">✕</button>
          <div className="progress"><div className="progress-fill" style={{ width: `${(run.pos / run.items.length) * 100}%` }} /></div>
          <span className="play-title">{run.title}</span>
          <span className="play-count">{run.pos + 1}/{run.items.length}</span>
        </div>
        <p className="exam-title muted">{run.title}</p>
        <Question
          entry={entry}
          seed={run.seed + run.pos}
          no={it.no}
          prompt={it.prompt}
          onDone={ok => {
            progressStore.record(it.ref, ok);
            const results = [...run.results, { no: it.no, entry, ok }];
            if (run.pos + 1 >= run.items.length) { setRun(null); setFinished({ ...run, results }); }
            else setRun({ ...run, pos: run.pos + 1, results });
            window.scrollTo({ top: 0 });
          }}
        />
      </div>
    );
  }

  const saved = loadRun();
  return (
    <div className="page">
      <h1 className="page-title">모의고사</h1>
      {saved && (
        <div className="card resume">
          <div><b>{saved.title}</b><div className="muted">{saved.pos}/{saved.items.length} 풀었어요</div></div>
          <button className="btn btn-primary" onClick={() => setRunState(saved)}>이어 풀기</button>
        </div>
      )}
      {GROUPS.map(g => (
        <section key={g.label} className="exam-group">
          <h2 className="setup-h">{g.label}</h2>
          <p className="muted exam-note">{g.note}</p>
          <div className="exam-list">
            {g.ids.map(id => {
              const e = exams.find(x => x.id === id)!;
              return (
                <div key={id} className="card exam-card">
                  <div className="exam-card-head"><b>{e.title}</b><span className="muted">{e.items.length}문항</span></div>
                  <div className="row">
                    <button className="btn btn-primary" onClick={() => start(e, false)}>순서대로</button>
                    <button className="btn" onClick={() => start(e, true)}>섞어서</button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
