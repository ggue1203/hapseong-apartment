import { useEffect, useMemo, useState } from 'react';
import { chapters, drugs } from '../data';
import { makeRng, randomSeed, shuffle } from '../lib/rng';
import { answer, current, startSession, summary, type Session } from '../quiz/session';
import { unitState } from '../store/progress';
import { progressStore, useProgress } from '../store/useProgress';
import { go } from '../nav';
import { Question, entryKey, parseEntry } from './Question';
import { Result } from './Result';

type Scope = { kind: 'all' } | { kind: 'unpaid' } | { kind: 'chapters'; chapters: number[] };

function drugEntries(scope: Scope, progress: ReturnType<typeof progressStore.get>): string[] {
  let list = drugs;
  if (scope.kind === 'chapters') list = drugs.filter(d => scope.chapters.includes(d.chapter));
  if (scope.kind === 'unpaid') list = drugs.filter(d => unitState(progress.items[d.id]) === 'unpaid');
  // 같은 약이 두 장에 있으면(diazepam, baclofen) 한 번만
  const seen = new Set<string>();
  return list.filter(d => { const k = d.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).map(d => entryKey(d.id, 'drug-id'));
}

const COUNTS = [10, 20, 40, 0];

export function Practice({ params }: { params: URLSearchParams }) {
  const progress = useProgress();
  const initial: Scope = params.get('scope') === 'unpaid' ? { kind: 'unpaid' } : params.get('ch') ? { kind: 'chapters', chapters: params.get('ch')!.split(',').map(Number) } : { kind: 'all' };
  const [scope, setScope] = useState<Scope>(initial);
  const [count, setCount] = useState(20);
  const [session, setSession] = useState<Session | null>(null);
  const [title, setTitle] = useState('');
  const [seed, setSeed] = useState(randomSeed);
  const rnd = useMemo(() => makeRng(seed + 1), [seed]);

  const available = drugEntries(scope, progress);

  function start(entries: string[], t: string) {
    const s = randomSeed();
    setSeed(s);
    const list = shuffle(entries, makeRng(s));
    setSession(startSession(count && list.length > count ? list.slice(0, count) : list));
    setTitle(t);
  }
  const scopeTitle = scope.kind === 'all' ? '약물 전체' : scope.kind === 'unpaid' ? '미납 세대 방문' : scope.chapters.length === 1 ? `${scope.chapters[0]}층 ${chapters.find(c => c.no === scope.chapters[0])?.title}` : `${scope.chapters.length}개 층`;

  // 아파트에서 층/미납으로 들어오면 바로 시작
  useEffect(() => {
    if (params.get('go') === '1' && available.length) { start(available, scopeTitle); history.replaceState(null, '', '#/practice'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (session) {
    const cur = current(session);
    if (!cur) {
      const sum = summary(session);
      return (
        <Result
          title={title}
          total={sum.total}
          correct={sum.correct}
          best={sum.best}
          wrong={sum.wrong.map(e => ({ entry: e }))}
          onRetryWrong={() => { setSession(startSession(shuffle(sum.wrong, makeRng(randomSeed())))); setTitle(title + ' · 틀린 것'); }}
          onAgain={() => start(available, scopeTitle)}
          onHome={() => { setSession(null); go('apartment'); }}
        />
      );
    }
    const doneCount = new Set(session.done.map(d => d.ref)).size;
    return (
      <div className="play">
        <div className="play-bar">
          <button className="btn-link" onClick={() => setSession(null)} aria-label="그만하기">✕</button>
          <div className="progress"><div className="progress-fill" style={{ width: `${(doneCount / session.total) * 100}%` }} /></div>
          <span className="play-count">{Math.min(doneCount + 1, session.total)}/{session.total}</span>
          {session.combo >= 2 && <span className="combo" key={session.combo}>🔥{session.combo}</span>}
        </div>
        <Question
          entry={cur}
          seed={seed + session.done.length}
          onDone={ok => {
            progressStore.record(parseEntry(cur).ref, ok);
            setSession(answer(session, ok, rnd));
            window.scrollTo({ top: 0 });
          }}
        />
      </div>
    );
  }

  const unpaidCount = drugEntries({ kind: 'unpaid' }, progress).length;
  const picked = scope.kind === 'chapters' ? scope.chapters : [];
  return (
    <div className="page">
      <h1 className="page-title">풀기</h1>
      <section className="card setup">
        <h2 className="setup-h">어디를 풀까요?</h2>
        <div className="row">
          <button className={`chip${scope.kind === 'all' ? ' on' : ''}`} onClick={() => setScope({ kind: 'all' })}>약물 전체</button>
          <button className={`chip${scope.kind === 'unpaid' ? ' on' : ''}`} onClick={() => setScope({ kind: 'unpaid' })} disabled={!unpaidCount}>미납 세대 {unpaidCount}</button>
        </div>
        <h3 className="setup-sub">층(장) 고르기</h3>
        <div className="chapter-grid">
          {chapters.map(c => {
            const on = picked.includes(c.no);
            return (
              <button key={c.no} className={`chapter-chip${on ? ' on' : ''}`} onClick={() => {
                const next = on ? picked.filter(x => x !== c.no) : [...picked, c.no].sort((a, b) => a - b);
                setScope(next.length ? { kind: 'chapters', chapters: next } : { kind: 'all' });
              }}>
                <b>{c.no}</b><span>{c.title}</span>
              </button>
            );
          })}
        </div>
        <h3 className="setup-sub">문항 수</h3>
        <div className="row">
          {COUNTS.map(n => <button key={n} className={`chip${count === n ? ' on' : ''}`} onClick={() => setCount(n)}>{n || '전부'}</button>)}
        </div>
      </section>
      <div className="sticky-start">
        <button className="btn btn-primary btn-block" disabled={!available.length} onClick={() => start(available, scopeTitle)}>
          {scopeTitle} · {count && available.length > count ? count : available.length}문항 시작
        </button>
      </div>
    </div>
  );
}
