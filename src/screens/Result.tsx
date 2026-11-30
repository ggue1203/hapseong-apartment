import { entryLabel } from './Question';

type Props = {
  title: string;
  total: number;
  correct: number;
  best?: number;
  wrong: { entry: string; no?: number }[];
  onRetryWrong?: () => void;
  onAgain: () => void;
  onHome: () => void;
};

export function Result({ title, total, correct, best, wrong, onRetryWrong, onAgain, onHome }: Props) {
  const pct = total ? Math.round((correct / total) * 100) : 0;
  const msg = pct === 100 ? '전 세대 입주 완료! 🎉' : pct >= 80 ? '거의 다 왔어요 ✨' : pct >= 50 ? '불이 절반 넘게 켜졌어요 💡' : '미납 세대를 찾아가 봐요 🔦';
  return (
    <div className="result">
      <p className="muted">{title}</p>
      <div className="score"><span className="score-num">{correct}</span><span className="muted"> / {total}</span></div>
      <p className="score-msg">{msg}{best ? ` · 최고 콤보 ${best}` : ''}</p>
      {wrong.length > 0 && (
        <div className="card wrong-list">
          <h3>틀린 문항 {wrong.length}개</h3>
          <ul>{wrong.map(w => <li key={w.entry}>{w.no !== undefined && <b>{w.no}번 </b>}{entryLabel(w.entry)}</li>)}</ul>
        </div>
      )}
      <div className="result-actions">
        {wrong.length > 0 && onRetryWrong && <button className="btn btn-primary btn-block" onClick={onRetryWrong}>틀린 것만 다시</button>}
        <button className="btn btn-block" onClick={onAgain}>한 판 더</button>
        <button className="btn btn-block" onClick={onHome}>아파트로</button>
      </div>
    </div>
  );
}
