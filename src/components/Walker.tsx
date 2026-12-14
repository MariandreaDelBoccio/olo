import { useEffect, useRef } from "react";
import { WALKER } from "../art";
import { useReducedMotion, useSeen } from "../hooks";

/**
 * The client's own line drawing (a walk with the dachshund), traced to vector
 * so it can draw itself: the pen goes round every line, then the ink settles.
 */
export function Walker({ className = "", delay = 300, onView = false }: { className?: string; delay?: number; onView?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();
  // below the fold it waits to be seen, so the drawing happens in front of you
  const seen = useSeen(ref, "0px 0px -20% 0px");
  const go = !onView || seen;

  useEffect(() => {
    const svg = ref.current;
    if (!svg || !go) return;
    const paths = Array.from(svg.querySelectorAll<SVGPathElement>("path"));
    if (reduced) {
      svg.classList.add("is-inked");
      return;
    }
    paths.forEach((p) => {
      const len = p.getTotalLength();
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
    });
    svg.getBoundingClientRect();
    const t = window.setTimeout(() => {
      svg.classList.add("is-drawing");
      paths.forEach((p) => (p.style.strokeDashoffset = "0"));
    }, delay);
    const t2 = window.setTimeout(() => svg.classList.add("is-inked"), delay + 2600);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(t2);
    };
  }, [reduced, delay, go]);

  return (
    <svg ref={ref} className={`walker ${className}${go ? "" : " is-waiting"}`} viewBox={`0 0 ${WALKER.w} ${WALKER.h}`} aria-hidden="true">
      {WALKER.paths.map((d, i) => (
        <path key={i} d={d} fillRule="evenodd" />
      ))}
    </svg>
  );
}
