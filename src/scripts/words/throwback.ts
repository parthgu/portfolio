import type { Act } from "./act";
import type { Word } from "./letters";
import { type Mover, Spring, Timers, clamp, move } from "./motion";

/**
 * Throwback UI is a library of glossy, retro-style components, and one word of its site's
 * headline is a blue button. Its name turns into that button, as if it were made of jelly: a
 * blob of gel swells out of the middle of the name, runs on past the ends, and wobbles until
 * it is still. The name shrinks to fit inside, its letters bounce with the gel, and each one
 * changes into the library's own typeface as the gel reaches it.
 *
 * How it looks is in global.css (see "Throwback UI"). This file moves it: it says how far open
 * the button is, how tall, and where each letter has got to.
 */

/** How small the name is inside the button. The stylesheet has the same figure. */
const FIT = 0.86;

/** How wide the blob is to begin with, in em. The stylesheet has the same figure. */
const BLOB = 0.5;

/** How stiff and how damped it is: loose when it comes, and quick and firm when it goes. */
const COMES = { gel: [250, 17], name: [210, 20] } as const;
const GOES = { gel: [620, 46], name: [560, 44] } as const;

/**
 * The T of Figtree fills more of its room than the I does, so with the word in the middle of
 * the button its ink would be to the left of it, by this much, in em.
 */
const LEAN = 0.038;

/** Long enough to stop wobbling, and then to be looked at. */
const SHOWN = 1700;

export function throwback({ el, letters }: Word): Act {
  const timers = new Timers();
  const text = letters.map((letter) => letter.char).join("");
  // The letter in the other typeface is drawn by the stylesheet, so it is never read or copied.
  for (const letter of letters) letter.el.dataset.char = letter.char;
  const face = getComputedStyle(letters[0]!.el, "::after");

  /** How far the button has opened. Past 1 it is longer than it should be, and on its way back. */
  const gel = new Spring();
  /** How far the name has shrunk to fit. */
  const name = new Spring();
  /** The middle of every letter in the two typefaces, in em from the middle of the name. */
  let from: number[] = [];
  let to: number[] = [];
  /** How wide the button is, in em. */
  let width = 0;

  const mover: Mover = {
    step(dt) {
      gel.step(dt);
      name.step(dt);
      // There is nothing less than closed for it to bounce to.
      if (gel.to === 0 && gel.x < 0) gel.x = gel.v = 0;
    },
    paint() {
      const resting = gel.resting && name.resting;
      if (resting) {
        gel.x = gel.to;
        name.x = name.to;
        gel.v = name.v = 0;
      }
      const open = Math.max(0, gel.x);
      const shrunk = clamp(name.x, 0, 1);
      const scale = 1 - (1 - FIT) * name.x;

      el.style.setProperty("--open", open.toFixed(4));
      el.style.setProperty("--shown", clamp(open * 9, 0, 1).toFixed(3));
      el.style.setProperty("--shrunk", name.x.toFixed(4));
      // There is only so much gel. While it runs outwards it is flatter, and fuller on its way back.
      const swell = clamp(1 - gel.v * 0.03, 0.72, 1.25) * (0.55 + 0.45 * clamp(open * 2.2, 0, 1));
      el.style.setProperty("--swell", swell.toFixed(4));

      // How far the gel goes to either side. None at all when it is closed.
      const half = ((BLOB + (width - BLOB) * open) / 2) * clamp(open * 15, 0, 1);
      letters.forEach(({ el: letter }, i) => {
        const x = from[i]! + (to[i]! - from[i]!) * shrunk;
        const at = x * scale;
        letter.style.setProperty("--dx", `${(x - from[i]!).toFixed(4)}em`);
        // The middle of the name is thrown about the most.
        letter.style.setProperty("--dy", `${(gel.v * 0.013 * Math.cos(at * 0.55)).toFixed(4)}em`);
        letter.style.setProperty("--changed", clamp((half - Math.abs(at) - 0.02) / 0.3, 0, 1).toFixed(3));
      });
      return !resting;
    },
  };

  /** Where every letter of the name is in a typeface, and how wide the name is in it. */
  function measure(fontFamily = "", letterSpacing = "") {
    // Set on the side, so that it does not matter what the name itself is doing just now.
    const probe = document.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    probe.textContent = text;
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
    Object.assign(probe.style, { fontFamily, letterSpacing });
    el.append(probe);
    const size = parseFloat(getComputedStyle(probe).fontSize);
    const box = probe.getBoundingClientRect();
    const range = document.createRange();
    const middles = letters.map((_, i) => {
      range.setStart(probe.firstChild!, i);
      range.setEnd(probe.firstChild!, i + 1);
      const letter = range.getBoundingClientRect();
      return (letter.left + letter.right - box.left - box.right) / 2 / size;
    });
    probe.remove();
    return { middles, width: box.width / size };
  }

  function place() {
    const page = measure();
    from = page.middles;
    // The button is as long as the ink of the name, which is this much less than its box.
    width = page.width - 0.03;
    to = measure(face.fontFamily, face.letterSpacing).middles.map((x) => x + LEAN);
    move(mover);
  }

  function go(on: boolean) {
    const how = on ? COMES : GOES;
    [gel.stiffness, gel.damping] = how.gel;
    [name.stiffness, name.damping] = how.name;
    gel.to = name.to = on ? 1 : 0;
    move(mover);
  }

  place();
  // Newsreader is drawn wider for its size when it is small, so the figures change with the window.
  let waiting = 0;
  new ResizeObserver(() => {
    window.clearTimeout(waiting);
    waiting = window.setTimeout(place, 150);
  }).observe(el);
  document.fonts
    .load(`${face.fontWeight} 1em ${face.fontFamily}`, text)
    .then(place)
    .catch(() => {});

  return {
    enter() {
      timers.clear();
      go(true);
    },
    leave() {
      timers.clear();
      go(false);
    },
    show() {
      timers.clear();
      go(true);
      timers.after(SHOWN, () => go(false));
    },
  };
}
