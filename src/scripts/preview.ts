import { LIT, type Lit } from "./focus";
import { type Mover, Spring, clamp, move } from "./words/motion";

/**
 * The picture that floats beside the pointer.
 *
 * While a project's note is pointed at, that project's picture is shown next to it and
 * follows the pointer, on a spring, so it arrives a moment after the pointer does and
 * settles. It never covers the note it belongs to, or the big name that is performing
 * for it: it stands to the side of the note where there is room, and above or below it
 * where there is not.
 *
 * Tabbing to a note shows the picture too, standing still beside the note. A tap does
 * not: there is no pointer for it to follow.
 */

/** Between the picture and the note, and between the picture and the edge of the window. */
const GAP = 28;
const EDGE = 8;
/** How far the picture leans the way the pointer has gone along the note. */
const DRIFT = 40;

export function preview() {
  const el = document.querySelector<HTMLElement>("[data-preview]");
  if (!el) return;

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const x = new Spring(150, 21);
  const y = new Spring(150, 21);
  /** Where the mouse is, once there has been one. */
  let mouse: { x: number; y: number } | null = null;
  /** The note the picture is standing beside, while it is shown. */
  let note: HTMLElement | null = null;
  /** What was last brought forward, in case the mouse turns up only after it was. */
  let last: Lit = { id: null, from: null, pinned: false };

  const mover: Mover = {
    step(dt) {
      x.step(dt);
      y.step(dt);
    },
    paint() {
      const resting = still || (x.resting && y.resting);
      if (resting) {
        x.x = x.to;
        y.x = y.to;
      }
      el.style.transform = `translate3d(${x.x.toFixed(2)}px,${y.x.toFixed(2)}px,0)`;
      return !resting;
    },
  };

  /** Where the picture should be: its top left corner, in the window. */
  function aim() {
    if (!note) return;
    const box = note.getBoundingClientRect();
    const w = el!.offsetWidth;
    const h = el!.offsetHeight;
    const wide = document.documentElement.clientWidth;
    const tall = window.innerHeight;

    // What it follows: the pointer while it is on the note, or else the middle of the note.
    const inside =
      !still && mouse && mouse.x >= box.left && mouse.x <= box.right && mouse.y >= box.top && mouse.y <= box.bottom;
    const at = inside && mouse ? mouse : { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const along = (at.x - box.left) / box.width - 0.5;
    const down = (at.y - box.top) / box.height - 0.5;

    let left: number;
    let top: number;
    if (box.left - GAP - w >= EDGE) {
      // Room to the left of the note, as there is when the notes are in the margin.
      left = box.left - GAP - w + along * DRIFT;
      top = at.y - h / 2;
    } else if (box.right + GAP + w <= wide - EDGE) {
      left = box.right + GAP + along * DRIFT;
      top = at.y - h / 2;
    } else {
      // A narrow window: above the note, or below it when the note is near the top.
      left = at.x - w / 2;
      top = box.top - GAP - h >= EDGE ? box.top - GAP - h + down * DRIFT : box.bottom + GAP + down * DRIFT;
    }
    left = clamp(left, EDGE, wide - w - EDGE);
    top = clamp(top, EDGE, tall - h - EDGE);

    // The big name is performing for this note. Stand clear of it.
    const name = document.querySelector<HTMLElement>(".name[data-lit]")?.getBoundingClientRect();
    if (name && left < name.right + GAP && left + w > name.left && top < name.bottom && top + h > name.top) {
      top = name.top - h - 12 >= EDGE ? name.top - h - 12 : name.bottom + 12;
    }

    x.to = left;
    y.to = top;
  }

  function show(next: HTMLElement) {
    const arriving = !note;
    note = next;
    aim();
    if (arriving) {
      // Start beside where it is going, not wherever it was last seen.
      x.x = x.to;
      y.x = y.to + (still ? 0 : 14);
      x.v = y.v = 0;
    }
    el!.classList.add("is-on");
    move(mover);
  }

  function hide() {
    note = null;
    el!.classList.remove("is-on");
  }

  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      const first = !mouse;
      mouse = { x: event.clientX, y: event.clientY };
      if (first) {
        // The first sign of a mouse: the pictures can start loading now. And if its
        // first move landed straight on a note, that note is already forward.
        el.hidden = false;
        consider();
      } else if (note) {
        aim();
        move(mover);
      }
    },
    { passive: true },
  );

  // The page moving under a pointer that is holding still moves the note, too.
  window.addEventListener(
    "scroll",
    () => {
      if (!note) return;
      aim();
      move(mover);
    },
    { passive: true },
  );

  document.addEventListener(LIT, (event) => {
    last = (event as CustomEvent<Lit>).detail;
    consider();
  });

  /** Show the picture, or put it away, for whatever is forward now. */
  function consider() {
    const { id, from, pinned } = last;
    const target = from?.closest<HTMLElement>(".note") ?? null;
    const has = id ? el!.querySelector(`.preview__shot[data-note="${CSS.escape(id)}"]`) : null;
    // Only for a note that was pointed at or tabbed to. A tap pins a note with no
    // pointer on it, and a touch screen never unhides the picture at all. (It is too soon
    // to ask for :hover here. When the page has moved under the mouse, Safari says what the
    // mouse is on first, and :hover catches up later.)
    if (target && has && !pinned && !el!.hidden) show(target);
    else hide();
  }
}
