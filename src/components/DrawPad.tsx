import { useEffect, useRef, useState } from 'react';

type Pt = { x: number; y: number; p: number };
type Stroke = Pt[];

/** 펜슬·손가락 그리기 칸. 펜 입력이 한 번이라도 들어오면 이후 손가락(손바닥) 입력은 무시 */
export function DrawPad({ height }: { height?: number | string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const cur = useRef<Stroke | null>(null);
  const penSeen = useRef(false);
  const [count, setCount] = useState(0);

  function redraw() {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = getComputedStyle(c).color;
    for (const s of [...strokes.current, ...(cur.current ? [cur.current] : [])]) {
      for (let i = 1; i < s.length; i++) {
        const a = s[i - 1], b = s[i];
        ctx.lineWidth = 1.2 + 2.6 * (b.p || 0.5);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      if (s.length === 1) { ctx.beginPath(); ctx.arc(s[0].x, s[0].y, 1.5, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  useEffect(() => {
    const c = canvas.current!, w = wrap.current!;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const r = w.getBoundingClientRect();
      c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
      c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
      redraw();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(w);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = (e: React.PointerEvent): Pt => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, p: e.pointerType === 'pen' ? e.pressure : 0.5 };
  };
  const accept = (e: React.PointerEvent) => {
    if (e.pointerType === 'pen') penSeen.current = true;
    return !(penSeen.current && e.pointerType === 'touch');
  };

  return (
    <div className="drawpad">
      <div className="drawpad-canvas" ref={wrap} style={height ? { height } : undefined}>
        <canvas
          ref={canvas}
          onPointerDown={e => { if (!accept(e)) return; e.currentTarget.setPointerCapture(e.pointerId); cur.current = [pos(e)]; redraw(); }}
          onPointerMove={e => { if (!cur.current || !accept(e)) return; const evs = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent]; for (const ne of evs) { const r = canvas.current!.getBoundingClientRect(); cur.current.push({ x: ne.clientX - r.left, y: ne.clientY - r.top, p: ne.pointerType === 'pen' ? ne.pressure : 0.5 }); } redraw(); }}
          onPointerUp={() => { if (cur.current) { strokes.current.push(cur.current); cur.current = null; setCount(strokes.current.length); redraw(); } }}
          onPointerCancel={() => { cur.current = null; redraw(); }}
        />
        {count === 0 && <span className="drawpad-hint">여기에 구조를 그려 보세요</span>}
      </div>
      <div className="drawpad-tools">
        <button type="button" className="chip" disabled={!count} onClick={() => { strokes.current.pop(); setCount(strokes.current.length); redraw(); }}>↶ 되돌리기</button>
        <button type="button" className="chip" disabled={!count} onClick={() => { strokes.current = []; setCount(0); redraw(); }}>지우기</button>
      </div>
    </div>
  );
}
