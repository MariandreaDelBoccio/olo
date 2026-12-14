/**
 * Where OLO is looking. Every living logo on the page reads from here: the
 * pointer, the thing you are hovering, or (on touch, when idle) a slow wander.
 */
type Pt = { x: number; y: number };

let pointer: Pt | null = null;
let lastMove = 0;
let focus: HTMLElement | null = null;
let scrollKick = 0; // touch screens: a glance in the direction you scroll
let lastY = typeof window !== "undefined" ? window.scrollY : 0;

if (typeof window !== "undefined") {
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      lastMove = performance.now();
    },
    { passive: true },
  );
  window.addEventListener(
    "pointerdown",
    (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      lastMove = performance.now();
    },
    { passive: true },
  );
  window.addEventListener(
    "scroll",
    () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      scrollKick = Math.max(-1, Math.min(1, scrollKick + dy / 120));
    },
    { passive: true },
  );
}

export function lookAt(el: HTMLElement | null) {
  focus = el;
}

/** The point the eyes should look at, in viewport pixels, for an eye at (ex, ey). */
export function gazeTarget(ex: number, ey: number, now: number): Pt {
  scrollKick *= 0.94;
  if (focus) {
    const r = focus.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  if (pointer && now - lastMove < 2600) return pointer;
  // idle: a slow, curious look around, nudged by the scroll
  const t = now / 1000;
  return {
    x: ex + Math.sin(t * 0.7) * 260 + Math.sin(t * 1.9) * 60,
    y: ey + Math.cos(t * 0.5) * 120 + scrollKick * 400,
  };
}

/** A wink from the right eye: the call to action is flirting back. */
export function wink() {
  window.dispatchEvent(new CustomEvent("olo:wink"));
}
