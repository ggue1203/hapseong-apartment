import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { basics, CATEGORIES, CATEGORY_LABEL, chapters, drugById, basicById } from '../data';
import { dayStreak, todayStr, unitState, type Unit } from '../store/progress';
import { useProgress } from '../store/useProgress';
import { useLayout } from '../hooks/useLayout';
import { go } from '../nav';
import { BasicCard, DrugCard } from '../components/ItemCard';
import { skyFor } from '../lib/sky';

type Floor = { key: string; no: number; title: string; ids: string[]; practice: Record<string, string> };

const drugFloors: Floor[] = chapters.map(c => ({ key: 'd' + c.no, no: c.no, title: c.title, ids: c.ids, practice: { ch: String(c.no), go: '1' } }));
const basicFloors: Floor[] = CATEGORIES.map((c, i) => ({ key: 'b' + c, no: i + 1, title: CATEGORY_LABEL[c], ids: basics.filter(b => b.category === c).map(b => b.id), practice: { b: 'basic', cat: c, go: '1' } }));

const SEEN_KEY = 'hapseong.apt.done.v1';
function loadSeen(): string[] { try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]'); } catch { return []; } }
function saveSeen(v: string[]) { try { localStorage.setItem(SEEN_KEY, JSON.stringify(v)); } catch { /* 무시 */ } }

const UNIT_LABEL: Record<Unit, string> = { empty: '빈집', lit: '불 켜짐', moved: '입주 완료', unpaid: '미납' };

function Building({ name, floors, units, celebrate, onUnit }: { name: string; floors: Floor[]; units: Record<string, Unit>; celebrate: string[]; onUnit: (id: string) => void }) {
  const total = floors.reduce((n, f) => n + f.ids.length, 0);
  const moved = floors.reduce((n, f) => n + f.ids.filter(id => units[id] === 'moved').length, 0);
  return (
    <section className="building" aria-label={name}>
      <div className="rooftop" aria-hidden><span className="antenna" /><span className="cross-sign" /></div>
      <div className="roof"><span>{name}</span><span className="roof-count">{moved}/{total} 입주</span></div>
      <div className="floors">
        {[...floors].reverse().map(f => {
          const done = f.ids.every(id => units[id] === 'moved');
          return (
            <div key={f.key} className={`floor${done ? ' floor-done' : ''}${celebrate.includes(f.key) ? ' floor-celebrate' : ''}`}>
              <button className="floor-label" onClick={() => go('practice', f.practice)} title={`${f.title} 풀기`}>
                <b>{f.no}층</b><span>{f.title}</span>{done && <span aria-label="전 세대 입주">🎉</span>}
              </button>
              <div className="windows">
                {f.ids.map((id, i) => (
                  <button key={id} className={`win win-${units[id]}`} style={{ ['--i' as string]: i }} onClick={() => onUnit(id)} aria-label={`${f.no}${String(i + 1).padStart(2, '0')}호 ${UNIT_LABEL[units[id]]}`} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="lobby" aria-hidden />
    </section>
  );
}

// 하늘 위쪽 별 자리(%): 왼쪽, 위
const STARS: [number, number][] = [[6, 14], [14, 52], [23, 8], [31, 70], [44, 22], [57, 58], [66, 12], [74, 44], [88, 30], [95, 64]];

/** 입주율에 따라 새벽 → 맑은 아침으로 밝아지는 하늘, 그 앞에 건물 */
function Skyline({ rate, children }: { rate: number; children: ReactNode }) {
  const s = skyFor(rate);
  const style = { '--sky-top': s.top, '--sky-mid': s.mid, '--sky-bottom': s.bottom, '--stars': s.stars, '--sun': s.sun } as CSSProperties;
  return (
    <div className="skyline" style={style}>
      <div className="sky-deco" aria-hidden>
        <span className="sun" /><span className="moon" />
        <span className="cloud cloud-1" /><span className="cloud cloud-2" />
        {STARS.map(([x, y], i) => <span key={i} className="star" style={{ left: x + '%', top: y + '%' }} />)}
      </div>
      <p className="sky-phase">{s.phase} · 입주 {Math.round(rate * 100)}%</p>
      {children}
      <div className="street" aria-hidden />
    </div>
  );
}

export function Apartment() {
  const progress = useProgress();
  const layout = useLayout();
  const [dong, setDong] = useState<'drug' | 'basic'>('drug');
  const [sheet, setSheet] = useState<string | null>(null);

  const units = useMemo(() => {
    const u: Record<string, Unit> = {};
    for (const f of [...drugFloors, ...basicFloors]) for (const id of f.ids) u[id] = unitState(progress.items[id]);
    return u;
  }, [progress]);

  const doneFloors = [...drugFloors, ...basicFloors].filter(f => f.ids.every(id => units[id] === 'moved')).map(f => f.key);
  const [celebrate, setCelebrate] = useState<string[]>([]);
  useEffect(() => {
    const seen = loadSeen();
    const fresh = doneFloors.filter(k => !seen.includes(k));
    if (fresh.length) { setCelebrate(fresh); saveSeen([...seen, ...fresh]); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneFloors.join()]);

  const all = Object.values(units);
  const count = (s: Unit) => all.filter(x => x === s).length;
  const streak = dayStreak(progress.days, todayStr());
  const rate = all.length ? count('moved') / all.length : 0;
  const unpaidDrug = drugFloors.flatMap(f => f.ids).filter(id => units[id] === 'unpaid').length;
  const unpaidBasic = basicFloors.flatMap(f => f.ids).filter(id => units[id] === 'unpaid').length;

  const drugB = <Building name="💊 약물동" floors={drugFloors} units={units} celebrate={celebrate} onUnit={setSheet} />;
  const basicB = <Building name="🧪 기초동" floors={basicFloors} units={units} celebrate={celebrate} onUnit={setSheet} />;
  const d = sheet ? drugById(sheet) : undefined;
  const b = sheet ? basicById(sheet) : undefined;

  return (
    <div className="page apartment">
      <h1 className="page-title"><span className="brand-cross" aria-hidden />합성학 아파트</h1>
      <section className="card apt-summary">
        <div className="stats">
          <div><span className="stat-num">{count('moved')}</span><span className="stat-label">입주 완료</span></div>
          <div><span className="stat-num lit">{count('lit')}</span><span className="stat-label">불 켜짐</span></div>
          <div><span className="stat-num bad">{count('unpaid')}</span><span className="stat-label">미납</span></div>
          <div><span className="stat-num">{streak}</span><span className="stat-label">연속 공부일</span></div>
        </div>
        <div className="legend">
          <span><i className="win win-empty" />빈집</span><span><i className="win win-lit" />한 번 맞힘</span><span><i className="win win-moved" />두 번 연속(입주)</span><span><i className="win win-unpaid" />최근에 틀림</span>
        </div>
        <div className="row">
          <button className="btn btn-primary" disabled={!unpaidDrug} onClick={() => go('practice', { scope: 'unpaid', go: '1' })}>🔦 약물 미납 {unpaidDrug}</button>
          <button className="btn" disabled={!unpaidBasic} onClick={() => go('practice', { b: 'basic', scope: 'unpaid', go: '1' })}>🔦 기초 미납 {unpaidBasic}</button>
        </div>
      </section>
      {layout === 'tablet' ? (
        <Skyline rate={rate}><div className="buildings">{drugB}{basicB}</div></Skyline>
      ) : (
        <>
          <div className="seg" role="tablist">
            <button role="tab" aria-selected={dong === 'drug'} className={`seg-item${dong === 'drug' ? ' on' : ''}`} onClick={() => setDong('drug')}>💊 약물동</button>
            <button role="tab" aria-selected={dong === 'basic'} className={`seg-item${dong === 'basic' ? ' on' : ''}`} onClick={() => setDong('basic')}>🧪 기초동</button>
          </div>
          <Skyline rate={rate}>{dong === 'drug' ? drugB : basicB}</Skyline>
        </>
      )}
      <p className="muted apt-tip">층 이름을 누르면 그 층만 풀고, 창문을 누르면 그 세대를 볼 수 있어요.</p>
      {sheet && (d || b) && (
        <div className="sheet-backdrop" onClick={() => setSheet(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="sheet-top"><span className="muted">{UNIT_LABEL[units[sheet]]}</span><button className="btn-link" onClick={() => setSheet(null)} aria-label="닫기">✕</button></div>
            {d ? <DrugCard d={d} /> : <BasicCard b={b!} />}
          </div>
        </div>
      )}
    </div>
  );
}
