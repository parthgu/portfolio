import { LIT, type Lit } from "../focus";
import { type Mover, Spring, Timers, clamp, move } from "../words/motion";
import type { View } from "./view";

/**
 * Blumey's wallpaper, behind the page.
 *
 * Blumey is a moving wallpaper grown from a word. While its name or its note is forward,
 * this page has one too: the app's own picture for the word "indigo". The page opens around
 * the name until all of it shows, and closes over it again when it is let go.
 *
 * It has to look as if it was there all along. So the picture is as big as the window and in
 * its place from the start, and only the opening moves. That goes the way a drop does: it
 * swells at the name, lets go, rushes out in waves, and slows down as it spreads.
 *
 * What draws it is fetched once the page has loaded, and nothing runs until it is wanted.
 * Without WebGL there is no wallpaper, and Blumey comes forward as any other name does.
 */

/** The project it belongs to, and the word it is grown from. */
const BLUMEY = "blumey";
const WORD = "indigo";

/**
 * The moment the picture starts from, in seconds since 1970. At some moments it is all one
 * colour around the name, and opening the page onto that looks like a blob that swells.
 * From this one on there are several, wherever in the window the name is.
 */
const MOMENT = 1811326431;

/** The name lets go of the opening little by little, over this many seconds. */
const LET_GO = 0.32;

/** On a hover it all goes this many times as fast. The preview, which nobody asked for, takes its time. */
const BRISK = 1.25;

/** Once the pointer has left, the whole of the wallpaper is gone in this many seconds. */
const GONE = 0.21;

/** How far the waves in its edge go at first, and how far once it has settled. */
const WAVES = 0.55;
const SETTLED = 0.12;

/** How wide its soft edge is, in em of the name: by the name, and once it has settled. */
const SOFT = 0.6;
const SOFTER = 2.6;

/** On first sight the page opens only this far, in em of the name, and for this many ms. */
const GLIMPSE = 1.3;
const GLIMPSED = 1900;

/** Everything on the page with an ink of its own. On the wallpaper that ink is white. */
const PARTS = ".masthead, .statement, .name, .note, .links li, .footer";

let show = () => {};

/** Open the page a little around the name, and close it again. */
export const glimpse = () => show();

export function wallpaper() {
  const word = document.querySelector<HTMLElement>(`.word[data-word="${BLUMEY}"]`);
  if (!word) return;

  const root = document.documentElement;
  const parts = [...document.querySelectorAll<HTMLElement>(PARTS)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const canvas = document.createElement("canvas");
  canvas.className = "wallpaper";
  canvas.setAttribute("aria-hidden", "true");
  canvas.hidden = true;
  document.body.append(canvas);

  let view: View | null = null;
  let wanted: "none" | "a little" | "all" = "none";
  /**
   * How far the page is open: at 0 not at all, and from 1 the whole of the window. The spring
   * is stiff but heavily damped, so it is quick to get going and takes its time to settle.
   */
  const open = new Spring(135, 34.5);
  /** Where that is going, where it was when it set off, and how far it has been let go, from 0 to 1. */
  let aim = 0;
  let from = 0;
  let free = 0;
  /** Whether it is closing because it was left, and not because the preview is over. */
  let left = false;
  /** Seconds it has been showing for. They stop when it is put away, so the picture is where it was left. */
  let clock = 0;
  const timers = new Timers();
  let drawn = 0;

  const mover: Mover = {
    step(dt) {
      clock += dt;
      if (left) {
        // It is off at full speed, and still quick by the name, so that the last of it does not
        // linger there. From the corners of the window this takes as long as GONE says.
        open.v = (-1.16 * (open.x + 0.4)) / GONE;
        open.x += open.v * dt;
        return;
      }
      // Nobody asked for the preview, so it opens slower than the rest goes.
      const pace = wanted === "a little" ? 1 : BRISK;
      // Held by the name at first, then a rush, and then slower and slower as it spreads.
      free = Math.min(free + (dt * pace) / LET_GO, 1);
      open.to = from + (aim - from) * (free * free * (3 - 2 * free)) ** 2;
      open.step(dt * pace);
    },
    paint() {
      if (wanted === "none" && open.x <= 0) {
        putAway();
        return false;
      }
      // Once only the picture moves, 60 frames a second is plenty.
      const now = performance.now();
      if (!(open.resting || open.x >= 1) || now - drawn > 12) {
        drawn = now;
        draw();
      }
      return !still;
    },
  };

  /** Where the page opens from, and how far that has to go. All in px, from the top left of the window. */
  function measure() {
    const wide = window.innerWidth;
    const tall = window.innerHeight;
    const box = word!.getBoundingClientRect();
    const em = parseFloat(getComputedStyle(word!).fontSize);
    // A line through the middle of the capitals, short of the ends by about as much as it
    // is from their tops. If the name is out of sight, the edge of the window nearest it.
    const name = {
      x: box.left + box.width / 2,
      y: clamp(box.bottom - 0.68 * em, 0, tall),
      half: box.width / 2 - 0.3 * em,
    };
    /** From that line to a point. */
    const to = (x: number, y: number) => Math.hypot(Math.max(Math.abs(x - name.x) - name.half, 0), y - name.y);

    // Even the deepest wave has to get past the furthest corner, with all of its soft edge.
    const corner = Math.max(to(0, 0), to(wide, 0), to(0, tall), to(wide, tall));
    const full = (corner + SOFTER * em) * Math.exp(SETTLED);
    return { wide, tall, em, name, to, full };
  }

  function draw() {
    const { wide, tall, em, name, to, full } = measure();
    canvas.hidden = false;
    root.dataset.wallpaper = left ? "left" : "";

    const x = clamp(open.x, 0, 1);
    const reach = x * full;
    // It starts as a drop in the middle of the name, and is soon as long as the name is.
    const half = name.half * (1 - Math.exp(-(((2.2 * reach) / em) ** 2)));
    const waves = WAVES + (SETTLED - WAVES) * x;
    const edge = (SOFT + (SOFTER - SOFT) * x) * em;
    view!.draw({ time: MOMENT + clock, clock, name: { ...name, half }, em, reach, waves, edge, whole: x === 1 });

    // The parts of the page that are open by now. The page's own ink can be read on the
    // wallpaper, and white ink cannot on a light page, so a part changes late, once a slow wave
    // has got to the middle of it. When the preview closes, the name changes back a moment
    // ahead, because an ink takes a moment to change. When the wallpaper is left there is no
    // time for any of that, and everything changes back at once.
    const front = reach * Math.exp(-waves / 2) - edge / 2 + Math.min(open.v, 0) * full * 0.06;
    const inked = parts.map((part) => {
      if (left) return false;
      // The name has to wait until its capitals are covered.
      if (part.contains(word)) return front > 0.35 * em;
      const box = (part.querySelector(".word") ?? part).getBoundingClientRect();
      const [l, r] = [clamp(box.left, 0, wide), clamp(box.right, 0, wide)];
      const [t, b] = [clamp(box.top, 0, tall), clamp(box.bottom, 0, tall)];
      return to((l + r) / 2, (t + b) / 2) < front;
    });
    parts.forEach((part, i) => part.toggleAttribute("data-inked", inked[i]));
  }

  function putAway() {
    open.x = open.v = 0;
    canvas.hidden = true;
    // A canvas keeps its memory while it is hidden, unless it has no size.
    canvas.width = canvas.height = 1;
    delete root.dataset.wallpaper;
    for (const part of parts) part.removeAttribute("data-inked");
  }

  /** `over` is for the end of the preview, when nobody has left. */
  function want(next: typeof wanted, over = false) {
    timers.clear();
    const was = wanted;
    wanted = next;
    left = next === "none" && !over;
    // Going from the name to its note changes nothing, and what is closed or closing stays so.
    if (!view || (next === was && (next === "none" || !canvas.hidden))) return;
    const { em, full } = measure();
    const little = (GLIMPSE * em) / full;
    // Both ways it aims a little past the end, so that it does not take forever to get there.
    aim = next === "all" ? 1.04 : next === "a little" ? little : -0.05;
    // Nothing holds it when it closes. By 0.88 its edge is still past the corners of the window,
    // so when it is left it sets off from there, and not from out of sight.
    free = next === "none" ? 1 : 0;
    open.x = Math.min(open.x, left ? 0.88 : 1);
    from = next === "all" ? Math.max(open.x, little) : open.x;
    if (still) open.x = from = Math.max(aim, 0);
    move(mover);
  }

  document.addEventListener(LIT, (event) => {
    want((event as CustomEvent<Lit>).detail.id === BLUMEY ? "all" : "none");
  });

  show = () => {
    // Not while something is forward, whether that is Blumey or anything else.
    if (root.dataset.focus) return;
    want("a little");
    if (view) timers.after(GLIMPSED, () => want("none", true));
  };

  const load = async () => {
    try {
      const { View } = await import("./view");
      view = new View(canvas, WORD);
    } catch {
      // No WebGL, or no connection.
      return;
    }
    // It may have been asked for before it was ready.
    if (wanted === "a little") show();
    else want(wanted);
  };
  if (document.readyState === "complete") load();
  else window.addEventListener("load", load);
}
