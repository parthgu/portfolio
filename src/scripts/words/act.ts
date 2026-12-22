/**
 * What a name can do.
 *
 * Each project has a file here that returns one of these for its name. index.ts is the
 * only thing that calls them: on the pointer, on the keyboard, when the name's note is
 * brought forward, and once on first sight.
 */

/** Where the pointer is, in em from the top left corner of the name, and how fast. */
export interface Point {
  x: number;
  y: number;
  /** In em per second. */
  speed: number;
}

export interface Act {
  /**
   * The pointer has arrived, or the keyboard has, or the name's note in the margin was
   * brought forward (then there is no point).
   */
  enter?(at: Point | null): void;
  move?(at: Point): void;
  leave?(): void;
  /** Do the trick once, unprompted, and go back to rest. */
  show(): void;
}
