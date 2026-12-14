import { useEffect, useId, useRef } from "react";
import { LOGO } from "../art";
import { gazeTarget } from "../gaze";
import { useReducedMotion } from "../hooks";

/**
 * The OLO logo, alive. The two o's are eyes and the l is the nose: with
 * `pupils` they look at you (or at what you hover); they always blink now and
 * then. Shapes are traced from the client's own lettering.
 */

// the holes of the two o's (fitted ellipses, logo units)
const HOLES = [
  { cx: 137, cy: 212, rx: 72, ry: 84 },
  { cx: 523, cy: 215, rx: 72, ry: 84 },
];
const PUPIL = 27;

type Props = {
  pupils?: boolean;
  sleepy?: boolean;
  className?: string;
  label?: string;
};

export function Logo({ pupils = false, sleepy = false, className = "", label = "OLO" }: Props) {
  const uid = useId().replace(/:/g, "");
  const svg = useRef<SVGSVGElement>(null);
  const eyes = useRef<(SVGGElement | null)[]>([]);
  const lids = useRef<(SVGGElement | null)[]>([]);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const reduced = useReducedMotion();

  // look
  useEffect(() => {
    if (!pupils || reduced) return;
    let raf = 0;
    const cur = HOLES.map(() => ({ x: 0, y: 0 }));
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const el = svg.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) return;
      const k = r.width / LOGO.w;
      HOLES.forEach((h, i) => {
        const ex = r.left + h.cx * k;
        const ey = r.top + h.cy * k;
        const t = gazeTarget(ex, ey, now);
        const dx = t.x - ex;
        const dy = t.y - ey;
        const d = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, d / (r.width * 0.9));
        const mx = h.rx - PUPIL - 8;
        const my = h.ry - PUPIL - 8;
        const tx = (dx / d) * mx * reach;
        const ty = (dy / d) * my * reach;
        cur[i].x += (tx - cur[i].x) * 0.16;
        cur[i].y += (ty - cur[i].y) * 0.16;
        dots.current[i]?.setAttribute("cx", (h.cx + cur[i].x).toFixed(1));
        dots.current[i]?.setAttribute("cy", (h.cy + cur[i].y).toFixed(1));
        // the whole o leans a touch the same way: it reads as a head turning
        eyes.current[i]?.setAttribute("transform", `translate(${(cur[i].x * 0.12).toFixed(2)} ${(cur[i].y * 0.1).toFixed(2)})`);
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pupils, reduced]);

  // blink, and wink when asked
  useEffect(() => {
    if (reduced || sleepy) return;
    let timer = 0;
    const blink = (which: number[]) =>
      which.forEach((i) => {
        const g = lids.current[i];
        if (!g) return;
        g.classList.remove("is-blink");
        void g.getBBox();
        g.classList.add("is-blink");
      });
    const loop = () => {
      blink([0, 1]);
      // sometimes a double blink, like a real one
      if (Math.random() < 0.25) window.setTimeout(() => blink([0, 1]), 260);
      timer = window.setTimeout(loop, 2600 + Math.random() * 3800);
    };
    timer = window.setTimeout(loop, 1400 + Math.random() * 1500);
    const onWink = () => blink([1]);
    window.addEventListener("olo:wink", onWink);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("olo:wink", onWink);
    };
  }, [reduced, sleepy]);

  const paths = [LOGO.o1, LOGO.o2];
  return (
    <svg
      ref={svg}
      className={`logo${sleepy ? " is-sleepy" : ""} ${className}`}
      viewBox={`0 0 ${LOGO.w} ${LOGO.h}`}
      role="img"
      aria-label={label}
    >
      <defs>
        {HOLES.map((h, i) => (
          <clipPath id={`${uid}-hole${i}`} key={i}>
            <ellipse cx={h.cx} cy={h.cy} rx={h.rx} ry={h.ry} transform={`rotate(-11 ${h.cx} ${h.cy})`} />
          </clipPath>
        ))}
      </defs>
      {paths.map((d, i) => (
        <g key={i} ref={(el) => void (eyes.current[i] = el)}>
          <g className="lid" ref={(el) => void (lids.current[i] = el)}>
            <path d={d} fillRule="evenodd" />
            {pupils && (
              <g clipPath={`url(#${uid}-hole${i})`}>
                <circle ref={(el) => void (dots.current[i] = el)} className="pupil" cx={HOLES[i].cx} cy={HOLES[i].cy} r={PUPIL} />
              </g>
            )}
          </g>
        </g>
      ))}
      <path d={LOGO.l} fillRule="evenodd" />
    </svg>
  );
}
