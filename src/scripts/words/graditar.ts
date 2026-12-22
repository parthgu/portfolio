import type { Act, Point } from "./act";
import { baseline } from "./letters";
import { Timers } from "./motion";

/**
 * Graditar grows a gradient from a seed, so its name grows one: from the point where
 * the pointer first touched it, or, when nothing is pointing at it, from the dot of
 * its i. The gradient is Graditar's own, for the seed "graditar", worked out when the
 * page was built.
 *
 * The name is never cut into letters: the colour is a background showing through the
 * type, behind ink with a round hole in it, and widening the hole is plain CSS (see
 * "Graditar" in global.css). All this file does is say where the hole is and how wide
 * it has to get, and open it once when the name first comes into view.
 */

/** Centre of the dot within the i, in em, for Newsreader at the weight of the names. */
const DOT_ACROSS = 0.143;

export function graditar(el: HTMLElement): Act {
  const holder = el.querySelector<HTMLElement>(".w");
  const node = holder?.firstChild;
  const timers = new Timers();

  const at = (holder?.textContent ?? "").indexOf("i");
  /** How far along the name the dot is, in em. */
  let dot = 0;
  /** The painted box, in em: where it starts within the name, and how big it is. */
  let box = { x: 0, y: 0, w: 0, h: 0 };
  /** The hole is where the pointer came in, not on the dot. */
  let pointed = false;

  /** Find the dot and the box. All of it moves a little as the name is resized. */
  function measure() {
    if (!holder || !node || at < 0) return;
    const range = document.createRange();
    range.setStart(node, at);
    range.setEnd(node, at + 1);
    const size = parseFloat(getComputedStyle(holder).fontSize);
    const outer = el.getBoundingClientRect();
    const inner = holder.getBoundingClientRect();
    dot = (range.getBoundingClientRect().left - inner.left) / size + DOT_ACROSS;
    box = {
      x: (inner.left - outer.left) / size,
      y: (inner.top - outer.top) / size,
      w: inner.width / size,
      h: inner.height / size,
    };
    el.style.setProperty("--baseline", `${baseline(holder).toFixed(4)}em`);
    if (!pointed) seed(null);
  }

  /** Put the hole where the pointer is, or back on the dot when there is no pointer. */
  function seed(from: Point | null) {
    if (!holder) return;
    pointed = Boolean(from);
    if (!from) {
      holder.style.setProperty("--seed-x", `${dot.toFixed(4)}em`);
      // The stylesheet knows how high the dot is, and how far it is to the ends from there.
      holder.style.removeProperty("--seed-y");
      el.style.removeProperty("--reach");
      return;
    }
    const x = from.x - box.x;
    const y = from.y - box.y;
    // Wide enough to pass the corner furthest from where it started.
    const reach = Math.hypot(Math.max(x, box.w - x), Math.max(y, box.h - y)) + 0.1;
    holder.style.setProperty("--seed-x", `${x.toFixed(4)}em`);
    holder.style.setProperty("--seed-y", `${y.toFixed(4)}em`);
    el.style.setProperty("--reach", `${reach.toFixed(4)}em`);
  }

  measure();
  let waiting = 0;
  new ResizeObserver(() => {
    window.clearTimeout(waiting);
    waiting = window.setTimeout(measure, 150);
  }).observe(el);

  return {
    // The pointer says where it came in. The keyboard and the note have no point to give.
    enter: seed,
    show() {
      timers.clear();
      seed(null);
      el.classList.add("is-grown");
      timers.after(1700, () => el.classList.remove("is-grown"));
    },
  };
}
