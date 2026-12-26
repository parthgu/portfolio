/**
 * Brings one thing forward and lets the rest of the page recede.
 *
 * Everything that belongs together carries the same `data-note`: a note in the margin,
 * the phrase in the opening that names it, the big name of a project, and that
 * project's picture. Hovering or tabbing to a note, a phrase or a name brings them all
 * forward. On a touch screen, where nothing can hover, a tap on a phrase or a note pins
 * it; another tap or Escape lets go. A click with a mouse pins nothing: the pointer is
 * already on the thing, and it should let go when the pointer leaves.
 *
 * The mouse and the keyboard take turns: whichever was used last decides what is forward.
 *
 * This file only sets attributes, which global.css styles: `data-focus` on <html> while
 * something is forward, and `data-lit` on the things that are.
 *
 * It also says so out loud, with a `lit` event, so that a big name can start performing
 * when it is its note that was touched (see words/index.ts), and the picture can come
 * and stand beside the note (see preview.ts).
 */

/** What the `lit` event carries. */
export interface Lit {
  /** The note that is forward now, or null when nothing is. */
  id: string | null;
  /** What was touched to bring it forward. */
  from: Element | null;
  /** Only a tap holds it there. Neither the mouse nor the keyboard is on it. */
  pinned: boolean;
}

export const LIT = "lit";

/** How far the mouse has to go to count as used again, in px. Any less and it was only knocked. */
const KNOCK = 4;

/** Whether the keyboard was used last. */
let keys = false;

/**
 * Whether this is a mouse that is only lying there while the keyboard is used. Tab scrolls the
 * page to what it lands on, and a browser reports whatever that slides under the mouse as if
 * the mouse had gone to it. Nobody pointed at it, so it does not count.
 */
export const idle = (event: PointerEvent) => keys && event.pointerType === "mouse";

export function focus() {
  const root = document.documentElement;
  let hovered: Element | null = null;
  let pinned: Element | null = null;
  let shown: Lit = { id: null, from: null, pinned: false };

  const holder = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<HTMLElement>("[data-note]") : null;
  const idOf = (el: Element | null) => (el instanceof HTMLElement ? (el.dataset.note ?? null) : null);

  const render = () => {
    const from = hovered ?? pinned;
    const last = shown;
    const next: Lit = { id: idOf(from), from, pinned: from !== hovered };
    if (next.id === last.id && next.from === last.from && next.pinned === last.pinned) return;
    shown = next;

    // A quick pointer can go straight from a name to its own note. Nothing changes on the
    // page, but who is listening may care which of the two it is on.
    if (next.id !== last.id) {
      for (const el of document.querySelectorAll("[data-lit]")) el.removeAttribute("data-lit");
      if (next.id) {
        const all = `[data-note="${CSS.escape(next.id)}"]`;
        for (const el of document.querySelectorAll(all)) el.setAttribute("data-lit", "");
        root.dataset.focus = next.id;
      } else {
        delete root.dataset.focus;
      }
    }

    document.dispatchEvent(new CustomEvent<Lit>(LIT, { detail: next }));
  };

  const release = () => {
    hovered = null;
    pinned = null;
    render();
  };

  document.addEventListener("pointerover", (event) => {
    // Touch has no hover; a tap is handled as a click below.
    if (event.pointerType !== "mouse" || keys) return;
    hovered = holder(event.target);
    render();
  });

  root.addEventListener("pointerleave", () => {
    if (keys) return;
    hovered = null;
    render();
  });

  /** The mouse is used again, so what it is on counts, even if it was the page that put it there. */
  const wake = (event: MouseEvent) => {
    if (!keys) return;
    keys = false;
    hovered = holder(event.target);
    render();
  };

  /** Where on the screen the mouse was when it was last used. */
  let lay: { x: number; y: number } | null = null;

  // Heard before anything else on the page hears of the mouse, so that by then a big name can
  // tell whether it is in use (see words/index.ts).
  const early = { capture: true, passive: true };
  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      const { screenX: x, screenY: y } = event;
      lay ??= { x, y };
      if (keys && Math.hypot(x - lay.x, y - lay.y) < KNOCK) return;
      lay = { x, y };
      wake(event);
    },
    early,
  );
  document.addEventListener("wheel", wake, early);

  document.addEventListener("focusin", (event) => {
    const target = event.target;
    if (target instanceof Element && target.matches(":focus-visible")) {
      keys = true;
      hovered = holder(target);
      render();
    }
  });

  document.addEventListener("focusout", () => {
    hovered = null;
    render();
  });

  // What the last press was made with, for the browsers whose click does not say.
  let pressed = "";
  document.addEventListener("pointerdown", (event) => void (pressed = event.pointerType), true);

  /** A finger or a pen, not a mouse and not the Enter key. */
  const tapped = (event: MouseEvent) => {
    const said = (event as PointerEvent).pointerType;
    if (said) return said !== "mouse";
    // The keyboard's click has no pointer and counts no presses.
    return event.detail > 0 && pressed !== "" && pressed !== "mouse";
  };

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const ref = target?.closest<HTMLAnchorElement>("a.ref");
    const tap = tapped(event);

    if (ref?.dataset.note) {
      // A phrase is a link to its note. Here it goes only as far as it takes to see the
      // note, without moving the address on, and a tap brings the note forward as well.
      event.preventDefault();
      const id = ref.dataset.note;
      if (tap) pinned = idOf(pinned) === id ? null : ref;
      if (!tap || pinned) {
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.getElementById(`note-${id}`)?.scrollIntoView({
          block: "nearest",
          behavior: calm ? "auto" : "smooth",
        });
      }
    } else if (tap && !target?.closest("a, button")) {
      // A tap on a note pins it; a tap anywhere else lets go.
      const el = holder(target);
      pinned = el && idOf(el) !== idOf(pinned) ? el : null;
    } else if (!tap) {
      // A mouse or the keyboard has taken over. Nothing stays pinned behind it.
      pinned = null;
    }
    render();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") release();
  });

  // Coming back with the back button restores the page as it was left, which may be
  // with something forward and the pointer long gone.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) release();
  });
}
