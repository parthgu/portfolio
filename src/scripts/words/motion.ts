/**
 * The clock everything on the page moves to.
 *
 * A mover is stepped in small fixed slices of time, so a spring behaves the same on a
 * slow frame as on a fast one, and then painted once. When its paint says it has come
 * to rest it is dropped, and when nothing is left the clock stops.
 */

export interface Mover {
  /** Advance the physics by `dt` seconds. */
  step(dt: number): void;
  /** Write to the page. Return false once there is nothing left to move. */
  paint(): boolean;
}

const SLICE = 1 / 120;
const movers = new Set<Mover>();
let frame = 0;
let last = 0;

function tick(now: number) {
  // A tab that was in the background comes back with one enormous frame. Cap it. And a frame
  // can be dated before the moment it was asked for, but time does not run backwards.
  const elapsed = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  const slices = Math.max(1, Math.round(elapsed / SLICE));
  const dt = elapsed / slices;

  for (const mover of movers) {
    for (let i = 0; i < slices; i++) mover.step(dt);
    if (!mover.paint()) movers.delete(mover);
  }

  frame = movers.size ? requestAnimationFrame(tick) : 0;
}

/** Start moving something. Asking twice does no harm. */
export function move(mover: Mover) {
  movers.add(mover);
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

/** A value on a spring: set `to`, and `x` follows it there. */
export class Spring {
  x = 0;
  v = 0;
  to = 0;

  constructor(
    private stiffness = 180,
    private damping = 22,
  ) {}

  step(dt: number) {
    this.v += (-this.stiffness * (this.x - this.to) - this.damping * this.v) * dt;
    this.x += this.v * dt;
  }

  get resting() {
    return Math.abs(this.v) < 0.003 && Math.abs(this.x - this.to) < 0.0008;
  }
}

/** Timers that can all be called off at once, for a sequence that may be interrupted. */
export class Timers {
  private ids = new Set<number>();

  after(ms: number, run: () => void) {
    const id = window.setTimeout(() => {
      this.ids.delete(id);
      run();
    }, ms);
    this.ids.add(id);
  }

  clear() {
    for (const id of this.ids) window.clearTimeout(id);
    this.ids.clear();
  }
}

export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
