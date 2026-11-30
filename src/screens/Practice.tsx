import { useEffect, useMemo, useState } from 'react';
import { basics, CATEGORIES, CATEGORY_LABEL, chapters, drugs } from '../data';
import type { BasicCategory } from '../types';
import { makeRng, randomSeed, shuffle } from '../lib/rng';
import { answer, current, startSession, summary, type Session } from '../quiz/session';
import { unitState } from '../store/progress';
import { progressStore, useProgress } from '../store/useProgress';
import { go } from '../nav';
import { Question, entryKey, parseEntry } from './Question';
import { Result } from './Result';
import { usePlaying } from '../hooks/usePlaying';

type Building = 'drug' | 'basic';
type Scope = { kind: 'all' } | { kind: 'unpaid' } | { kind: 'chapters'; chapters: number[] } | { kind: 'categories'; categories: BasicCategory[] };
type Dir = 'name' | 'draw' | 'mix';

function entriesFor(building: Building, scope: Scope, dir: Dir, progress: ReturnType<typeof progressStore.get>): string[] {
  if (building === 'drug') {
    let list = drugs;
    if (scope.kind === 'chapters') list = drugs.filter(d => scope.chapters.includes(d.chapter));
    if (scope.kind === 'unpaid') list = drugs.filter(d => unitState(progress.items[d.id]) === 'unpaid');
    // 같은 약이 두 장에 있으면(diazepam, baclofen) 한 번만
    const seen = new Set<string>();
    return list.filter(d => { const k = d.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).map(d => entryKey(d.id, 'drug-id'));
  }
  let list = basics;
  if (scope.kind === 'categories') list = basics.filter(b => scope.categories.includes(b.category));
  if (scope.kind === 'unpaid') list = basics.filter(b => unitState(progress.items[b.id]) === 'unpaid');
  return list.map((b, i) => {
    const draw = dir === 'draw' || (dir === 'mix' && i % 2 === 1);
    return entryKey(b.id, draw ? (b.category === 'peptide' ? 'peptide-draw' : 'basic-draw') : 'basic-name');
  });
}

const COUNTS = [10, 20, 40, 0];

export function Practice({ params }: { params: URLSearchParams }) {
  const progress = useProgress();
  const [building, setBuilding] = useState<Building>(params.get('b') === 'basic' ? 'basic' : 'drug');
  const initial: Scope = params.get('scope') === 'unpaid' ? { kind: 'unpaid' }
    : params.get('ch') ? { kind: 'chapters', chapters: params.get('ch')!.split(',').map(Number) }
    : params.get('cat') ? { kind: 'categories', categories: params.get('cat')!.split(',') as BasicCategory[] }
    : { kind: 'all' };
  const [scope, setScope] = useState<Scope>(initial);
  const [dir, setDir] = useState<Dir>('mix');
  const [count, setCount] = useState(20);
  const [session, setSession] = useState<Session | null>(null);
  const [title, setTitle] = useState('');
  const [seed, setSeed] = useState(randomSeed);
  const rnd = useMemo(() => makeRng(seed + 1), [seed]);

  const available = entriesFor(building, scope, dir, progress);
  usePlaying(!!session && !!current(session));
  function start(entries: string[], t: string) {
    const s = randomSeed();
    setSeed(s);
    const list = shuffle(entries, makeRng(s));
    setSession(startSession(count && list.length > count ? list.slice(0, count) : list));
    setTitle(t);
  }
  const dong = building === 'drug' ? '약물동' : '기초동';
  const scopeTitle = scope.kind === 'all' ? `${dong} 전체`
    : scope.kind === 'unpaid' ? `${dong} 미납 세대`
    : scope.kind === 'chapters' ? (scope.chapters.length === 1 ? `${scope.chapters[0]}층 ${chapters.find(c => c.no === scope.chapters[0])?.title}` : `약물동 ${scope.chapters.length}개 층`)
    : scope.categories.map(c => CATEGORY_LABEL[c]).join('·');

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

  const unpaidCount = entriesFor(building, { kind: 'unpaid' }, dir, progress).length;
  const pickedCh = scope.kind === 'chapters' ? scope.chapters : [];
  const pickedCat = scope.kind === 'categories' ? scope.categories : [];
  return (
    <div className="page">
      <h1 className="page-title">풀기</h1>
      <div className="seg" role="tablist">
        {(['drug', 'basic'] as Building[]).map(b => (
          <button key={b} role="tab" aria-selected={building === b} className={`seg-item${building === b ? ' on' : ''}`} onClick={() => { setBuilding(b); setScope({ kind: 'all' }); }}>
            {b === 'drug' ? '💊 약물동' : '🧪 기초동'}
          </button>
        ))}
      </div>
      <section className="card setup">
        <h2 className="setup-h">어디를 풀까요?</h2>
        <div className="row">
          <button className={`chip${scope.kind === 'all' ? ' on' : ''}`} onClick={() => setScope({ kind: 'all' })}>전체</button>
          <button className={`chip${scope.kind === 'unpaid' ? ' on' : ''}`} onClick={() => setScope({ kind: 'unpaid' })} disabled={!unpaidCount}>미납 세대 {unpaidCount}</button>
        </div>
        {building === 'drug' ? (
          <>
            <h3 className="setup-sub">층(장) 고르기</h3>
            <div className="chapter-grid">
              {chapters.map(c => {
                const on = pickedCh.includes(c.no);
                return (
                  <button key={c.no} className={`chapter-chip${on ? ' on' : ''}`} onClick={() => {
                    const next = on ? pickedCh.filter(x => x !== c.no) : [...pickedCh, c.no].sort((a, b) => a - b);
                    setScope(next.length ? { kind: 'chapters', chapters: next } : { kind: 'all' });
                  }}>
                    <b>{c.no}</b><span>{c.title}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <h3 className="setup-sub">층 고르기</h3>
            <div className="row">
              {CATEGORIES.map(c => {
                const on = pickedCat.includes(c);
                return (
                  <button key={c} className={`chip${on ? ' on' : ''}`} onClick={() => {
                    const next = on ? pickedCat.filter(x => x !== c) : [...pickedCat, c];
                    setScope(next.length ? { kind: 'categories', categories: next } : { kind: 'all' });
                  }}>{CATEGORY_LABEL[c]} {basics.filter(b => b.category === c).length}</button>
                );
              })}
            </div>
            <h3 className="setup-sub">문제 방향</h3>
            <div className="row">
              {([['name', '구조 → 이름'], ['draw', '이름 → 구조'], ['mix', '섞어서']] as [Dir, string][]).map(([d, l]) => (
                <button key={d} className={`chip${dir === d ? ' on' : ''}`} onClick={() => setDir(d)}>{l}</button>
              ))}
            </div>
          </>
        )}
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
