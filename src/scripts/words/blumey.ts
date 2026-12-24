import type { Act } from "./act";
import type { Word } from "./letters";
import { Timers } from "./motion";

/**
 * Blumey's site is dressed as early Mac OS X, down to a blue gel button, and its name
 * turns into that button: a glass bead stretches out where the name was, the name shrinks
 * to fit inside, and the button throbs until it is let go or pressed.
 *
 * All of it is CSS (see "Blumey" in global.css), and so is turning it on for the pointer,
 * the keyboard and the note. This file numbers the letters, so that each can change ink
 * as the gel reaches it, and turns the button on once when the name first comes into view.
 */

/** Long enough to stretch out and throb once. */
const SHOWN = 2400;

export function blumey({ el, letters }: Word): Act {
  const timers = new Timers();
  for (const letter of letters) letter.el.style.setProperty("--i", String(letter.index));

  return {
    show() {
      timers.clear();
      el.classList.add("is-on");
      timers.after(SHOWN, () => el.classList.remove("is-on"));
    },
  };
}
