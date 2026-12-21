import type { Act } from "./act";
import type { Word } from "./letters";
import { Timers } from "./motion";

/**
 * NotePal turns notes into quizzes, so its name sets itself one: the vowels drop out,
 * leaving blanks, and are then filled back in, one at a time, in the app's blue.
 *
 * The movement itself is CSS (see "NotePal" in global.css). This only says when.
 */

const FIRST_ANSWER = 420;
const BETWEEN_ANSWERS = 230;

export function notepal(word: Word): Act {
  const blanks = word.letters.filter((letter) => "aeiou".includes(letter.char.toLowerCase()));
  const timers = new Timers();

  function ask() {
    timers.clear();
    for (const { el } of blanks) {
      el.classList.remove("is-answered");
      el.classList.add("is-blank");
    }
    blanks.forEach(({ el }, i) => {
      timers.after(FIRST_ANSWER + i * BETWEEN_ANSWERS, () => {
        el.classList.remove("is-blank");
        el.classList.add("is-answered");
      });
    });
  }

  function rest() {
    timers.clear();
    for (const { el } of blanks) el.classList.remove("is-blank", "is-answered");
  }

  return {
    enter: ask,
    leave: rest,
    show() {
      ask();
      timers.after(FIRST_ANSWER + blanks.length * BETWEEN_ANSWERS + 900, rest);
    },
  };
}
