import type { Act, Point } from "./act";
import { type Word, letterAt } from "./letters";
import { type Mover, Timers, clamp, move } from "./motion";

/**
 * Knockdown is a game about knocking things over, so its letters are targets: each one
 * falls flat on its back when the pointer hits it, and they all stand up again once
 * the pointer has gone.
 *
 * A letter is hinged along its baseline (see "Knockdown" in global.css, which also
 * sets the eye a little above the ground so a fallen letter can still be seen).
 */

const FLAT = Math.PI / 2;
/** How hard a tipped letter is pulled over, and what it loses to the air. */
const GRAVITY = 46;
const DRAG = 1.4;
/** How much of its speed a letter keeps when it hits the ground. */
const BOUNCE = 0.3;
/** The spring that stands a letter back up. */
const LIFT = 150;
const LIFT_DAMPING = 15;

/** How far each fallen letter lies off straight, in degrees. Fixed, so it is the same every time. */
const ASKEW = [-5, 3, -2, 6, -4, 2, 5, -6, 3];

interface Target {
  el: HTMLElement;
  /** 0 standing, FLAT on its back. */
  angle: number;
  speed: number;
  down: boolean;
  askew: number;
}

export function knockdown(word: Word): Act {
  const timers = new Timers();
  const targets: Target[] = word.letters.map(({ el }, i) => ({
    el,
    angle: 0,
    speed: 0,
    down: false,
    askew: ASKEW[i % ASKEW.length]!,
  }));

  const mover: Mover = {
    step(dt) {
      for (const t of targets) {
        if (t.down) {
          t.speed += (GRAVITY * Math.sin(t.angle + 0.06) - DRAG * t.speed) * dt;
          t.angle += t.speed * dt;
          if (t.angle >= FLAT) {
            t.angle = FLAT;
            t.speed = t.speed > 1.2 ? -t.speed * BOUNCE : 0;
          }
        } else {
          t.speed += (-LIFT * t.angle - LIFT_DAMPING * t.speed) * dt;
          t.angle += t.speed * dt;
        }
      }
    },
    paint() {
      let moving = false;
      for (const t of targets) {
        const still = t.down
          ? t.angle === FLAT && t.speed === 0
          : Math.abs(t.angle) < 0.001 && Math.abs(t.speed) < 0.01;
        if (still && !t.down) {
          t.angle = 0;
          t.speed = 0;
          t.el.style.transform = "";
        } else {
          const fallen = clamp(t.angle / FLAT, 0, 1);
          t.el.style.transform = `rotateY(${(t.askew * fallen).toFixed(2)}deg) rotateX(${t.angle.toFixed(4)}rad)`;
        }
        moving ||= !still;
      }
      return moving;
    },
  };

  function knock(t: Target, force = 3) {
    if (t.down) return;
    t.down = true;
    t.speed = Math.max(t.speed, force);
    move(mover);
  }

  function stand(t: Target) {
    t.down = false;
    move(mover);
  }

  function hit(at: Point) {
    const letter = letterAt(word, at.x, at.y);
    if (letter) knock(targets[letter.index]!, clamp(2.2 + at.speed * 0.5, 2.2, 9));
  }

  function reset(wait = 220) {
    timers.clear();
    targets.forEach((t, i) => timers.after(wait + i * 55, () => stand(t)));
  }

  return {
    enter(at) {
      timers.clear();
      if (at) hit(at);
      else targets.forEach((t, i) => timers.after(i * 55, () => knock(t, 4)));
    },
    move: hit,
    leave: () => reset(),
    show() {
      timers.clear();
      targets.forEach((t, i) => timers.after(i * 60, () => knock(t, 4)));
      timers.after(targets.length * 60 + 650, () => reset(0));
    },
  };
}
