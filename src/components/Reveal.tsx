import { useCallback, useEffect, useRef, useState } from "react";
import { img, useMedia, useReducedMotion, useSeen } from "../hooks";

/**
 * From line to colour: the piece starts as a pencil drawing and you paint the
 * colour in with a finger or the mouse. If nobody paints, a brush does a few
 * strokes by itself so the idea is never missed.
 */

const PIECES = [
  { id: "pets", label: "Con sus mascotas", alt: "Ilustración de dos personas en un banco con dos gatos y un perro" },
  { id: "family", label: "En familia", alt: "Retrato ilustrado de una familia: un niño en brazos de su madre y su padre al lado" },
] as const;

function load(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

export function Reveal() {
  const [piece, setPiece] = useState(0);
  const [painted, setPainted] = useState(0); // 0..1, roughly
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<{
    line?: HTMLImageElement;
    color?: HTMLImageElement;
    mask?: HTMLCanvasElement;
    layer?: HTMLCanvasElement;
    touched: boolean;
    raf: number;
    dirty: boolean;
    auto: number;
  }>({ touched: false, raf: 0, dirty: true, auto: 0 });
  const seen = useSeen(wrap);
  const reduced = useReducedMotion();
  // on a touch screen a finger both scrolls and paints: a tap turns the brush on,
  // and until "Listo" (or scrolling away) the drawing keeps the finger to itself
  const coarse = useMedia("(pointer: coarse)");
  const [brush, setBrush] = useState(false);
  const painting = !coarse || brush;
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !brush) return;
    // backup for browsers that ignore touch-action changes: no page scroll while painting
    const stop = (e: TouchEvent) => e.preventDefault();
    c.addEventListener("touchmove", stop, { passive: false });
    // leaving the drawing puts the brush down
    const io = new IntersectionObserver(([e]) => !e.isIntersecting && setBrush(false), { threshold: 0.2 });
    if (stage.current) io.observe(stage.current);
    return () => {
      c.removeEventListener("touchmove", stop);
      io.disconnect();
    };
  }, [brush]);

  const draw = useCallback(() => {
    const s = state.current;
    const c = canvas.current;
    if (!c || !s.line || !s.color || !s.mask || !s.layer) return;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(s.line, 0, 0, c.width, c.height);
    const l = s.layer.getContext("2d")!;
    l.globalCompositeOperation = "source-over";
    l.clearRect(0, 0, c.width, c.height);
    l.drawImage(s.color, 0, 0, c.width, c.height);
    l.globalCompositeOperation = "destination-in";
    l.drawImage(s.mask, 0, 0);
    ctx.drawImage(s.layer, 0, 0);
  }, []);

  const loop = useCallback(() => {
    const s = state.current;
    if (s.dirty) {
      s.dirty = false;
      draw();
    }
    s.raf = requestAnimationFrame(loop);
  }, [draw]);

  // a soft, slightly irregular brush dab
  const dab = (x: number, y: number, r: number) => {
    const m = state.current.mask;
    if (!m) return;
    const g = m.getContext("2d")!;
    const grad = g.createRadialGradient(x, y, r * 0.25, x, y, r);
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(0.7, "rgba(0,0,0,1)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    state.current.dirty = true;
  };

  const stroke = (x0: number, y0: number, x1: number, y1: number, r: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * 0.3)));
    for (let i = 1; i <= n; i++) dab(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r);
  };

  const measure = () => {
    const m = state.current.mask;
    if (!m) return;
    const w = 40;
    const h = Math.round((m.height / m.width) * w);
    const tiny = document.createElement("canvas");
    tiny.width = w;
    tiny.height = h;
    tiny.getContext("2d")!.drawImage(m, 0, 0, w, h);
    const d = tiny.getContext("2d")!.getImageData(0, 0, w, h).data;
    let a = 0;
    for (let i = 3; i < d.length; i += 4) a += d[i];
    setPainted(a / (255 * w * h));
  };

  const fill = (full: boolean) => {
    const m = state.current.mask;
    if (!m) return;
    const g = m.getContext("2d")!;
    g.clearRect(0, 0, m.width, m.height);
    if (full) {
      g.fillStyle = "#000";
      g.fillRect(0, 0, m.width, m.height);
    }
    state.current.dirty = true;
    setPainted(full ? 1 : 0);
  };

  // set up (and redo when the piece changes)
  useEffect(() => {
    let cancelled = false;
    const s = state.current;
    s.touched = false;
    window.clearInterval(s.auto);
    const id = PIECES[piece].id;
    Promise.all([load(img(`${id}-line`)), load(img(`${id}-color`))]).then(([line, color]) => {
      if (cancelled || !canvas.current) return;
      const c = canvas.current;
      c.width = line.naturalWidth;
      c.height = line.naturalHeight;
      s.line = line;
      s.color = color;
      s.mask = document.createElement("canvas");
      s.layer = document.createElement("canvas");
      s.mask.width = s.layer.width = c.width;
      s.mask.height = s.layer.height = c.height;
      setPainted(0);
      if (reduced) fill(true);
      s.dirty = true;
    });
    cancelAnimationFrame(s.raf);
    s.raf = requestAnimationFrame(loop);
    return () => {
      cancelled = true;
      cancelAnimationFrame(s.raf);
      window.clearInterval(s.auto);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [piece, loop, reduced]);

  // nobody painting? a few strokes by themselves, like a demo
  useEffect(() => {
    if (!seen || reduced) return;
    const s = state.current;
    const start = window.setTimeout(() => {
      if (s.touched || !canvas.current) return;
      const c = canvas.current;
      const W = c.width;
      const H = c.height;
      let t = 0;
      let px = W * 0.18;
      let py = H * 0.3;
      s.auto = window.setInterval(() => {
        if (s.touched) return window.clearInterval(s.auto);
        t += 0.045;
        // a loose zig-zag down the middle of the piece
        const x = W * (0.5 + Math.sin(t * 3.1) * 0.34);
        const y = H * (0.18 + t * 0.32 + Math.sin(t * 7) * 0.02);
        stroke(px, py, x, y, W * 0.075);
        px = x;
        py = y;
        if (t > 1.15) {
          window.clearInterval(s.auto);
          measure();
        }
      }, 16);
    }, 700);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(s.auto);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, piece, reduced]);

  // painting by hand
  const last = useRef<{ x: number; y: number } | null>(null);
  const lastMeasure = useRef(0);
  const toCanvas = (e: React.PointerEvent) => {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };
  const onDown = (e: React.PointerEvent) => {
    if (!painting) return;
    const s = state.current;
    s.touched = true;
    window.clearInterval(s.auto);
    (e.target as Element).setPointerCapture?.(e.pointerId);
    last.current = toCanvas(e);
    const c = canvas.current!;
    dab(last.current.x, last.current.y, c.width * 0.06);
  };
  const onMove = (e: React.PointerEvent) => {
    const c = canvas.current!;
    // a mouse paints just by passing over; a finger needs to be down
    if (e.pointerType === "mouse" ? false : !last.current) return;
    const p = toCanvas(e);
    const from = last.current ?? p;
    state.current.touched = true;
    window.clearInterval(state.current.auto);
    stroke(from.x, from.y, p.x, p.y, c.width * 0.06);
    last.current = p;
    const now = performance.now();
    if (now - lastMeasure.current > 220) {
      lastMeasure.current = now;
      measure();
    }
  };
  // a tap (not a scroll) on the drawing picks up the brush and leaves a first dab
  const onTap = (e: React.MouseEvent) => {
    if (painting) return;
    const s = state.current;
    s.touched = true;
    window.clearInterval(s.auto);
    setBrush(true);
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    dab(((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height, c.width * 0.06);
    measure();
  };
  const onUp = () => {
    if (last.current) measure();
    last.current = null;
  };
  const onLeave = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") {
      last.current = null;
      measure();
    }
  };

  const done = painted > 0.92;

  return (
    <div className="reveal" ref={wrap}>
      <div className="reveal-tabs" role="tablist" aria-label="Elige una pieza">
        {PIECES.map((p, i) => (
          <button key={p.id} role="tab" aria-selected={piece === i} className={piece === i ? "is-on" : ""} onClick={() => setPiece(i)}>
            {p.label}
          </button>
        ))}
      </div>
      <div className={`reveal-stage${coarse ? (brush ? " is-brush" : " is-idle") : ""}`} ref={stage}>
        <canvas
          ref={canvas}
          className="reveal-canvas"
          role="img"
          aria-label={PIECES[piece].alt}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={onLeave}
          onClick={onTap}
        />
        {coarse ? (
          brush ? (
            <button className="reveal-done" onClick={() => setBrush(false)}>
              Listo <span aria-hidden="true">✓</span>
            </button>
          ) : (
            <button className="reveal-start" onClick={() => setBrush(true)}>
              <span aria-hidden="true">✎</span> Toca para pintar
            </button>
          )
        ) : (
          <p className={`reveal-note${painted > 0.05 ? " is-faded" : ""}`} aria-hidden="true">
            pinta aquí <span>↓</span>
          </p>
        )}
      </div>
      <div className="reveal-actions">
        <button className="pill ghost" onClick={() => fill(!done)}>
          {done ? "Volver a la línea" : "Ver todo el color"}
        </button>
        <span className="reveal-meter" aria-hidden="true">
          <span style={{ transform: `scaleX(${Math.min(1, painted)})` }} />
        </span>
      </div>
    </div>
  );
}
