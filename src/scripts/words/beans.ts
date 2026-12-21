import type { Act, Point } from "./act";
import { type Word, letterAt } from "./letters";
import { type Mover, Spring, Timers, move } from "./motion";

/**
 * Beans, Boots & Blaze is a website for three dogs, and none of them can sit still.
 * Run the pointer along the name and each letter hops as it passes, landing in the
 * colour of the dog it belongs to. (The title on their own site does much the same,
 * and plays a note as well.)
 */

/** How high a letter jumps, in em, and how long it is off the ground, in seconds. */
const HEIGHT = 0.2;
const AIRTIME = 0.34;
const GRAVITY = (8 * HEIGHT) / AIRTIME ** 2;
const LIFTOFF = (GRAVITY * AIRTIME) / 2;

/** Which dog each word of the name belongs to. The comma and the ampersand are nobody's. */
const DOGS = ["beans", "boots", null, "blaze"] as const;

interface Hopper {
  el: HTMLElement;
  /** Height off the ground in em, and speed upwards. */
  up: number;
  speed: number;
  airborne: boolean;
  /** Squash on landing: 1 is the letter's own height. */
  squash: Spring;
}

export function beans(word: Word): Act {
  const timers = new Timers();
  const hoppers: Hopper[] = word.letters.map((letter) => {
    const dog = /[a-z]/i.test(letter.char) ? DOGS[letter.part] : null;
    if (dog) letter.el.dataset.dog = dog;
    const squash = new Spring(620, 20);
    squash.x = squash.to = 1;
    return { el: letter.el, up: 0, speed: 0, airborne: false, squash };
  });

  const mover: Mover = {
    step(dt) {
      for (const h of hoppers) {
        if (h.airborne) {
          h.speed -= GRAVITY * dt;
          h.up += h.speed * dt;
          if (h.up <= 0) {
            h.up = 0;
            h.speed = 0;
            h.airborne = false;
            h.squash.x = 0.88;
          }
        }
        h.squash.step(dt);
      }
    },
    paint() {
      let moving = false;
      for (const h of hoppers) {
        const still = !h.airborne && h.squash.resting;
        if (still) {
          h.squash.x = 1;
          h.el.style.transform = "";
        } else {
          // Stretch a little on the way up, and spread out sideways on landing.
          const tall = h.airborne ? 1 + Math.max(0, h.speed) * 0.035 : h.squash.x;
          // Half as much sideways as up and down, so a landing letter does not shove its neighbours.
          const wide = 1 + (1 - tall) * 0.5;
          h.el.style.transform = `translate3d(0,${(-h.up).toFixed(4)}em,0) scale(${wide.toFixed(4)},${tall.toFixed(4)})`;
        }
        moving ||= !still;
      }
      return moving;
    },
  };

  function hop(h: Hopper) {
    h.el.classList.add("is-lit");
    if (h.airborne) return;
    h.airborne = true;
    h.speed = LIFTOFF;
    move(mover);
  }

  function under(at: Point) {
    const letter = letterAt(word, at.x, at.y);
    if (letter) hop(hoppers[letter.index]!);
  }

  function wave() {
    timers.clear();
    hoppers.forEach((h, i) => timers.after(i * 42, () => hop(h)));
  }

  function calm() {
    timers.clear();
    for (const h of hoppers) h.el.classList.remove("is-lit");
  }

  return {
    enter(at) {
      timers.clear();
      if (at) under(at);
      else wave();
    },
    move: under,
    leave: calm,
    show() {
      wave();
      timers.after(hoppers.length * 42 + 1100, calm);
    },
  };
}
