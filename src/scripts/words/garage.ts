import type { Act } from "./act";
import type { Word } from "./letters";
import { type Mover, Spring, Timers, move } from "./motion";

/**
 * Garage pulls a car apart to show how it fits together, so its name comes apart the
 * same way: an exploded view, with a centre line through the parts and a numbered
 * callout on each.
 */

/** How far each letter ends up from the one before it, in em. */
const GAP = 0.2;
/** One letter starts a moment after the next, so the name peels apart from the far end. */
const STAGGER = 16;

/** How tall a letter stands, in em, so its callout can stop just above it. */
const CAP = 0.67;
const X_HEIGHT = 0.43;
const tall = (char: string) => char !== char.toLowerCase() || "bdfhklt".includes(char);

export function garage(word: Word): Act {
  const { el, letters } = word;
  const springs = letters.map(() => new Spring(200, 17));
  const timers = new Timers();
  const last = letters.length - 1;

  const axis = document.createElement("span");
  axis.className = "axis";
  el.append(axis);

  letters.forEach((letter, i) => {
    const callout = document.createElement("span");
    callout.className = "callout";
    callout.style.setProperty("--top", `${tall(letter.char) ? CAP : X_HEIGHT}em`);
    callout.style.setProperty("--i", String(i));
    const number = document.createElement("i");
    number.textContent = String(i + 1);
    callout.append(number);
    letter.el.append(callout);
  });

  const mover: Mover = {
    step(dt) {
      for (const spring of springs) spring.step(dt);
    },
    paint() {
      let moving = false;
      springs.forEach((spring, i) => {
        const resting = spring.resting;
        if (resting) spring.x = spring.to;
        moving ||= !resting;
        letters[i]!.el.style.transform = spring.x ? `translate3d(${(spring.x * i * GAP).toFixed(4)}em,0,0)` : "";
      });
      // The centre line reaches as far as the last part has travelled.
      el.style.setProperty("--travel", `${(springs[last]!.x * last * GAP).toFixed(4)}em`);
      return moving;
    },
  };

  function pull(apart: boolean) {
    timers.clear();
    el.classList.toggle("is-apart", apart);
    springs.forEach((spring, i) => {
      timers.after((apart ? last - i : i) * STAGGER, () => {
        spring.to = apart ? 1 : 0;
        move(mover);
      });
    });
  }

  return {
    enter: () => pull(true),
    leave: () => pull(false),
    show() {
      pull(true);
      timers.after(1500, () => pull(false));
    },
  };
}
