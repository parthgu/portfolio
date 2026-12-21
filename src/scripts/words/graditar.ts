import type { Act } from "./act";
import { baseline } from "./letters";
import { Timers } from "./motion";

/**
 * Graditar grows a gradient from a seed, so its name grows one from the dot of its i.
 * The gradient is Graditar's own, for the seed "graditar", worked out when the page
 * was built.
 *
 * The name is never cut into letters: the colour is a background showing through the
 * type, and hovering is plain CSS (see "Graditar" in global.css). All this file does
 * is find the dot, and open the colour once when the name first comes into view.
 */

/** Centre of the dot within the i, in em, for Newsreader at the weight of the names. */
const DOT_ACROSS = 0.143;

export function graditar(el: HTMLElement): Act {
  const holder = el.querySelector<HTMLElement>(".w");
  const node = holder?.firstChild;
  const timers = new Timers();

  const at = (holder?.textContent ?? "").indexOf("i");

  /** Tell the stylesheet where the dot is. Both figures move a little as the name is resized. */
  function find() {
    if (!holder || !node || at < 0) return;
    const range = document.createRange();
    range.setStart(node, at);
    range.setEnd(node, at + 1);
    const size = parseFloat(getComputedStyle(holder).fontSize);
    const across = (range.getBoundingClientRect().left - holder.getBoundingClientRect().left) / size;
    holder.style.setProperty("--seed-x", `${(across + DOT_ACROSS).toFixed(4)}em`);
    el.style.setProperty("--baseline", `${baseline(holder).toFixed(4)}em`);
  }

  find();
  let waiting = 0;
  new ResizeObserver(() => {
    window.clearTimeout(waiting);
    waiting = window.setTimeout(find, 150);
  }).observe(el);

  return {
    show() {
      timers.clear();
      el.classList.add("is-grown");
      timers.after(1700, () => el.classList.remove("is-grown"));
    },
  };
}
