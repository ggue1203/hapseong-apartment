import { useRef, useState } from 'react';
import { loadSettings, saveSettings, type DrawMode } from '../store/settings';
import { emptyProgress, exportJson, importJson, todayStr } from '../store/progress';
import { progressStore, useProgress } from '../store/useProgress';

export function Settings() {
  const progress = useProgress();
  const [s, setS] = useState(loadSettings);
  const [msg, setMsg] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const update = (drawMode: DrawMode) => { const n = { ...s, drawMode }; setS(n); saveSettings(n); };

  function download() {
    const blob = new Blob([exportJson(progress)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `합성학아파트-기록-${todayStr()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <div className="page">
      <h1 className="page-title">설정</h1>
      <section className="card setup">
        <h2 className="setup-h">이름 → 구조 문제 푸는 방법</h2>
        <p className="muted small">자동: 아이패드 가로 화면은 펜슬로 그리기, 폰은 구조 4개 중 고르기</p>
        <div className="row">
          {([['auto', '자동'], ['draw', '항상 그리기'], ['choose', '항상 고르기']] as [DrawMode, string][]).map(([v, l]) => (
            <button key={v} className={`chip${s.drawMode === v ? ' on' : ''}`} onClick={() => update(v)}>{l}</button>
          ))}
        </div>
      </section>
      <section className="card setup">
        <h2 className="setup-h">기록 옮기기</h2>
        <p className="muted small">기록은 이 기기에만 저장돼요. 폰 ↔ 아이패드로 옮기려면 파일로 내보낸 뒤 다른 기기에서 불러오세요. (푼 문항 {Object.keys(progress.items).length}개)</p>
        <div className="row">
          <button className="btn" onClick={download}>내보내기</button>
          <button className="btn" onClick={() => file.current?.click()}>불러오기</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={async e => {
            const f = e.target.files?.[0]; if (!f) return;
            try { progressStore.set(importJson(await f.text())); setMsg('기록을 불러왔어요.'); } catch { setMsg('기록 파일이 아니에요.'); }
            e.target.value = '';
          }} />
        </div>
        {msg && <p className="small" role="status">{msg}</p>}
      </section>
      <section className="card setup">
        <h2 className="setup-h">기록 지우기</h2>
        <p className="muted small">아파트 불이 모두 꺼지고 처음 상태로 돌아가요.</p>
        <div className="row">
          <button className="btn btn-bad-outline" onClick={() => { if (confirm('정말 모든 기록을 지울까요?')) { progressStore.set(emptyProgress()); setMsg('기록을 지웠어요.'); } }}>모든 기록 지우기</button>
        </div>
      </section>
      <p className="muted small credits">구조 그림: 합성학 아파트 정리 자료(엑셀 원본) · 잘린 19개와 기초 구조는 RDKit으로 다시 그림</p>
    </div>
  );
}
