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

function unitName(id: string): { main: string; sub?: string } {
  const d = drugById(id);
  if (d) return { main: d.name, sub: d.nameKo };
  const b = basicById(id);
  return { main: b?.name ?? id, sub: b && b.answer !== b.name ? b.answer : undefined };
}

/** 한 층 = 얇은 한 줄. 줄 전체를 누르면 그 층 시트가 열린다. */
function Building({ name, floors, units, celebrate, onFloor }: { name: string; floors: Floor[]; units: Record<string, Unit>; celebrate: string[]; onFloor: (key: string) => void }) {
  const total = floors.reduce((n, f) => n + f.ids.length, 0);
  const moved = floors.reduce((n, f) => n + f.ids.filter(id => units[id] === 'moved').length, 0);
  return (
    <section className="building" aria-label={name}>
      <div className="rooftop" aria-hidden><span className="antenna" /><span className="cross-sign" /></div>
      <div className="roof"><span>{name}</span><span className="roof-count">{moved}/{total} 입주</span></div>
      <div className="floors">
        {[...floors].reverse().map(f => {
          const done = f.ids.every(id => units[id] === 'moved');
          const fm = f.ids.filter(id => units[id] === 'moved').length;
          return (
            <button key={f.key} className={`floor${done ? ' floor-done' : ''}${celebrate.includes(f.key) ? ' floor-celebrate' : ''}`} onClick={() => onFloor(f.key)} aria-label={`${f.no}층 ${f.title}, ${f.ids.length}세대 중 ${fm}세대 입주`}>
              <span className="floor-label"><b>{f.no}</b><span>{f.title}</span></span>
              <span className="windows" aria-hidden>
                {f.ids.map((id, i) => <i key={id} className={`win win-${units[id]}`} style={{ ['--i' as string]: i }} />)}
              </span>
            </button>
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
      <div className="legend" aria-label="창문 색">
        <span><i className="win win-empty" />빈집</span><span><i className="win win-lit" />한 번</span><span><i className="win win-moved" />입주</span><span><i className="win win-unpaid" />틀림</span>
      </div>
      {children}
      <div className="street" aria-hidden />
    </div>
  );
}

/** 층 시트: 세대 목록(이름) → 누르면 그 세대 카드. ▲▼로 옆 층. */
function FloorSheet({ floors, floorKey, units, onFloor, onClose }: { floors: Floor[]; floorKey: string; units: Record<string, Unit>; onFloor: (key: string) => void; onClose: () => void }) {
  const [unit, setUnit] = useState<string | null>(null);
  useEffect(() => setUnit(null), [floorKey]);
  const idx = floors.findIndex(f => f.key === floorKey);
  const f = floors[idx];
  const isDrug = f.key.startsWith('d');
  const up = floors[idx + 1]?.key.startsWith(f.key[0]) ? floors[idx + 1] : undefined;
  const down = floors[idx - 1]?.key.startsWith(f.key[0]) ? floors[idx - 1] : undefined;
  const moved = f.ids.filter(id => units[id] === 'moved').length;
  const d = unit ? drugById(unit) : undefined;
  const b = unit ? basicById(unit) : undefined;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet floor-sheet" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={`${f.no}층 ${f.title}`}>
        <div className="sheet-top">
          {unit
            ? <button className="btn-link back" onClick={() => setUnit(null)}>‹ {f.no}층</button>
            : <div className="fs-title"><b>{isDrug ? '💊' : '🧪'} {f.no}층</b><span>{f.title}</span></div>}
          <div className="fs-nav">
            {!unit && <>
              <button className="btn-link" disabled={!up} onClick={() => up && onFloor(up.key)} aria-label="위층">▲</button>
              <button className="btn-link" disabled={!down} onClick={() => down && onFloor(down.key)} aria-label="아래층">▼</button>
            </>}
            <button className="btn-link" onClick={onClose} aria-label="닫기">✕</button>
          </div>
        </div>
        {unit && (d || b) ? (
          <>
            <p className="muted fs-state">{UNIT_LABEL[units[unit]]}</p>
            {d ? <DrugCard d={d} /> : <BasicCard b={b!} />}
          </>
        ) : (
          <>
            <button className="btn btn-primary btn-block" onClick={() => go('practice', f.practice)}>✏️ 이 층 풀기 <span className="fs-count">{moved}/{f.ids.length} 입주</span></button>
            <ul className="unit-list">
              {f.ids.map((id, i) => {
                const n = unitName(id);
                return (
                  <li key={id}>
                    <button className="unit-row" onClick={() => setUnit(id)}>
                      <i className={`win win-${units[id]}`} aria-hidden />
                      <span className="unit-no">{f.no}{String(i + 1).padStart(2, '0')}</span>
                      <span className="unit-name">{n.main}{n.sub && <small>{n.sub}</small>}</span>
                      <span className={`unit-state unit-state-${units[id]}`}>{UNIT_LABEL[units[id]]}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

export function Apartment() {
  const progress = useProgress();
  const layout = useLayout();
  const [dong, setDong] = useState<'drug' | 'basic'>('drug');
  const [floor, setFloor] = useState<string | null>(null);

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

  const drugB = <Building name="💊 약물동" floors={drugFloors} units={units} celebrate={celebrate} onFloor={setFloor} />;
  const basicB = <Building name="🧪 기초동" floors={basicFloors} units={units} celebrate={celebrate} onFloor={setFloor} />;

  return (
    <div className="page apartment">
      <section className="card apt-summary">
        <div className="stats">
          <div><span className="stat-num">{count('moved')}</span><span className="stat-label">입주</span></div>
          <div><span className="stat-num lit">{count('lit')}</span><span className="stat-label">불 켜짐</span></div>
          <div><span className="stat-num bad">{count('unpaid')}</span><span className="stat-label">미납</span></div>
          <div><span className="stat-num">{streak}</span><span className="stat-label">연속일</span></div>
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
      <p className="muted apt-tip">층을 누르면 그 층 약물·구조 목록과 [이 층 풀기]가 나와요.</p>
      {floor && <FloorSheet floors={[...drugFloors, ...basicFloors]} floorKey={floor} units={units} onFloor={setFloor} onClose={() => setFloor(null)} />}
    </div>
  );
}
