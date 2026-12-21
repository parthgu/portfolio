import type { Act, Point } from "./act";
import type { Word } from "./letters";
import { type Mover, Spring, Timers, clamp, move } from "./motion";

/**
 * Facey reads the expression on your face, so its name has one, and it follows the
 * pointer: below the name it smiles, above it frowns, and the bend leans to whichever
 * side the pointer is on. The colour follows the mood.
 */

/** How deep the smile gets, in em. */
const DEPTH = 0.17;
/** How far the pointer has to be above or below the middle for a full expression. */
const FULL = 0.62;
/** How far towards the pointer the middle of the mouth shifts. */
const LEAN = 0.3;

export function facey(word: Word): Act {
  const { el, letters } = word;
  // -1 is a full frown, 1 a full smile.
  const mood = new Spring(150, 13);
  // -1 to 1: which side the mouth is pulled to.
  const lean = new Spring(120, 16);
  const timers = new Timers();

  const mover: Mover = {
    step(dt) {
      mood.step(dt);
      lean.step(dt);
    },
    paint() {
      const resting = mood.resting && lean.resting;
      if (resting) {
        mood.x = mood.to;
        lean.x = lean.to;
      }

      const first = letters[0]!;
      const end = letters[letters.length - 1]!;
      const left = first.x + first.w / 2;
      const half = (end.x + end.w / 2 - left) / 2 || 1;
      const middle = left + half;
      const pull = lean.x * LEAN;
      const depth = mood.x * DEPTH;

      // A parabola with its lowest point where the mouth is pulled to. Each letter sits
      // on it and turns to follow its slope. Taking the average off keeps the name in place.
      const curve = (u: number) => 1 - ((u - pull) / (1 + Math.abs(pull))) ** 2;
      const us = letters.map((letter) => (letter.x + letter.w / 2 - middle) / half);
      const mean = us.reduce((sum, u) => sum + curve(u), 0) / us.length;

      letters.forEach((letter, i) => {
        if (resting && mood.x === 0) {
          letter.el.style.transform = "";
          return;
        }
        const u = us[i]!;
        const drop = depth * (curve(u) - mean);
        const slope = (depth * (curve(u + 0.01) - curve(u - 0.01))) / (0.02 * half);
        letter.el.style.transform = `translate3d(0,${drop.toFixed(4)}em,0) rotate(${Math.atan(slope).toFixed(4)}rad)`;
      });

      el.style.setProperty("--mood", mood.x.toFixed(3));
      return !resting;
    },
  };

  function feel(to: number, towards: number) {
    mood.to = clamp(to, -1, 1);
    lean.to = clamp(towards, -1, 1);
    move(mover);
  }

  /** The name's own middle, in em from its top left corner. */
  function centre() {
    const first = letters[0]!;
    const end = letters[letters.length - 1]!;
    return { x: (first.x + end.x + end.w) / 2, y: first.y + first.h / 2, half: (end.x + end.w - first.x) / 2 };
  }

  function follow(at: Point) {
    const c = centre();
    feel((at.y - c.y) / FULL, (at.x - c.x) / c.half);
  }

  return {
    reach: "row",
    enter(at) {
      timers.clear();
      if (at) follow(at);
      else feel(1, 0);
    },
    move: follow,
    leave() {
      timers.clear();
      feel(0, 0);
    },
    show() {
      feel(1, 0);
      timers.after(900, () => feel(0, 0));
    },
  };
}
