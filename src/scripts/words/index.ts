import { LIT, type Lit, idle } from "../focus";
import type { Act, Point } from "./act";
import { beans } from "./beans";
import { blumey } from "./blumey";
import { facey } from "./facey";
import { garage } from "./garage";
import { graditar } from "./graditar";
import { cut } from "./letters";
import { notepal } from "./notepal";
import { throwback } from "./throwback";

/**
 * Brings the project names to life.
 *
 * Every name on the page acts out the thing it names. This file decides when: while
 * the pointer is on a name, while the keyboard is, while its note in the margin is the
 * one brought forward, and once, unprompted, the first time a name is scrolled into
 * view. What each one does is in the file named after it.
 *
 * To give a new project a behaviour, write its file and add it to `acts` under the
 * project's `id` from src/data/site.ts.
 */

const acts: Record<string, (el: HTMLElement) => Act> = {
  notepal: (el) => notepal(cut(el)),
  throwback: (el) => throwback(cut(el)),
  blumey,
  graditar,
  garage: (el) => garage(cut(el)),
  facey: (el) => facey(cut(el)),
  beans: (el) => beans(cut(el)),
};

/** A pause before the first name performs, and between two that come into view together. */
const BEFORE_FIRST = 500;
const BETWEEN = 450;
/** On a touch screen, how long a name rests before it will perform again. */
const REST = 4000;
/**
 * How much of a name has to be inside the middle of the screen to count as in view.
 * Not quite all of it: on a screen with fractional pixels the browser's sum can stop
 * a hair short of 1, and then the name would never be seen at all.
 */
const IN_VIEW = 0.95;

interface Name {
  el: HTMLElement;
  /** The name's line in the list of names. The pointer counts as on the name anywhere in it. */
  row: HTMLElement;
  act: Act;
  /** The pointer is on it. A mouse that is only lying there does not count. */
  inside: boolean;
  /** Its note is what is forward, so it performs until that lets go. */
  held: boolean;
  /** Waiting in line for its first-sight performance. */
  queued: boolean;
  /** When it last performed, for someone or on its own. Zero if it never has. */
  performed: number;
}

/** The pointer or the keyboard is on it, so it is already performing for someone. */
const busy = (name: Name) => name.inside || name.el.matches(":focus-visible");

export async function names() {
  // Asked for less motion, the names stay as type. Graditar still colours, without growing.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // The letters are measured against the real typeface, so wait for it.
  await document.fonts?.ready;

  const live = new Map<Element, Name>();
  for (const el of document.querySelectorAll<HTMLElement>(".word[data-word]")) {
    const make = acts[el.dataset.word ?? ""];
    if (!make) continue;
    const row = el.closest<HTMLElement>(".name") ?? el;
    const name: Name = { el, row, act: make(el), inside: false, held: false, queued: false, performed: 0 };
    listen(name);
    live.set(el, name);
  }

  cited(live);

  // Coming back to the page with the back button restores it exactly as it was left,
  // which is mid-performance, with the pointer long gone. Put everything back to rest.
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    for (const name of live.values()) {
      name.inside = false;
      name.held = false;
      name.act.leave?.();
    }
  });

  firstSight(live);
}

/**
 * A name performs for as long as its note in the margin is the thing brought forward:
 * hovered, tabbed to, or pinned with a tap. It is the
 * show the keyboard gets, since there is no pointer on the name to follow.
 *
 * When it is the name itself that was touched, there is nothing to do here: the pointer
 * and the keyboard are already looked after in `listen`.
 */
function cited(live: Map<Element, Name>) {
  let holding: Name | null = null;

  document.addEventListener(LIT, (event) => {
    const { id, from } = (event as CustomEvent<Lit>).detail;
    let next: Name | null = null;
    for (const name of live.values()) {
      if (name.row.dataset.note === id && !(from && name.row.contains(from))) next = name;
    }
    if (next === holding) return;

    if (holding) {
      holding.held = false;
      // Unless the pointer has only moved from the note onto the name itself, in which
      // case `listen` is about to take over and there is nothing to stop.
      const arriving = Boolean(from && holding.row.contains(from));
      if (!busy(holding) && !arriving) holding.act.leave?.();
    }
    holding = next;
    if (next) {
      next.held = true;
      if (!busy(next)) {
        next.performed = performance.now();
        next.act.enter?.(null);
      }
    }
  });
}

/**
 * The first time a name is properly in view, it performs once.
 *
 * With a mouse that is the only unprompted performance: after it, a name waits to be
 * touched. A touch screen has no hovering, so there a name performs again each time it
 * comes back into view.
 */
function firstSight(live: Map<Element, Name>) {
  const touch = !matchMedia("(hover: hover)").matches;
  const line: Name[] = [];
  let running = false;

  const inView = (el: HTMLElement) => {
    const box = el.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= window.innerHeight;
  };

  const next = () => {
    const name = line.shift();
    running = Boolean(name);
    if (!name) return;
    name.queued = false;
    // A quick scroll can carry a name off screen before its turn. It keeps its turn
    // for when it comes back.
    if (busy(name) || name.held || !inView(name.el)) return next();
    name.performed = performance.now();
    name.act.show();
    window.setTimeout(next, BETWEEN);
  };

  const sight = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const name = live.get(entry.target);
        if (!name || name.queued || entry.intersectionRatio < IN_VIEW) continue;
        if (name.performed) {
          // With a mouse, once is enough, whether that was for someone or on its own.
          if (!touch) sight.unobserve(name.el);
          if (!touch || performance.now() - name.performed < REST) continue;
        }
        name.queued = true;
        line.push(name);
        if (!running) next();
      }
    },
    // The middle of the screen: a name performs when it has arrived, not at the edge.
    { rootMargin: "-10% 0px -20% 0px", threshold: IN_VIEW },
  );

  window.setTimeout(() => {
    for (const el of live.keys()) sight.observe(el);
  }, BEFORE_FIRST);
}

function listen(name: Name) {
  const { el, act, row: surface } = name;
  let last: { x: number; y: number; t: number } | null = null;

  /** The pointer in the name's own terms: em from its top left corner. */
  const point = (x: number, y: number, speed: number): Point => {
    const box = el.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(el).fontSize);
    return { x: (x - box.left) / size, y: (y - box.top) / size, speed: speed / size };
  };

  /** How fast the pointer is going, in px a second, and where it was last. */
  const track = (event: PointerEvent) => {
    const from = last;
    last = { x: event.clientX, y: event.clientY, t: event.timeStamp };
    if (!from || event.timeStamp <= from.t) return { from: null, speed: 0 };
    const distance = Math.hypot(event.clientX - from.x, event.clientY - from.y);
    return { from, speed: distance / ((event.timeStamp - from.t) / 1000) };
  };

  const arrive = (event: PointerEvent) => {
    name.inside = true;
    name.performed = performance.now();
    last = null;
    act.enter?.(point(event.clientX, event.clientY, track(event).speed));
  };

  surface.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch" || idle(event)) return;
    arrive(event);
  });

  surface.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || idle(event)) return;
    // The name slid under the mouse while that was lying there, and now it is used again.
    if (!name.inside) return arrive(event);
    if (!act.move) return;
    const { from, speed } = track(event);
    // A quick sweep can jump several letters between two events. Fill in the path, so
    // nothing the pointer crossed is missed.
    if (from) {
      const size = parseFloat(getComputedStyle(el).fontSize);
      const travelled = Math.hypot(event.clientX - from.x, event.clientY - from.y);
      const steps = Math.min(16, Math.floor(travelled / (size * 0.12)));
      for (let i = 1; i < steps; i++) {
        const along = i / steps;
        act.move(point(from.x + (event.clientX - from.x) * along, from.y + (event.clientY - from.y) * along, speed));
      }
    }
    act.move(point(event.clientX, event.clientY, speed));
  });

  surface.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "touch" || !name.inside) return;
    name.inside = false;
    if (!name.held) act.leave?.();
  });

  // The keyboard gets the same show the pointer does, and takes the name over from a mouse
  // that was left lying on it.
  el.addEventListener("focus", () => {
    if (!el.matches(":focus-visible")) return;
    name.inside = false;
    name.performed = performance.now();
    if (!name.held) act.enter?.(null);
  });
  el.addEventListener("blur", () => {
    if (!name.inside && !name.held) act.leave?.();
  });
}
