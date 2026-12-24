/**
 * Cutting a name into letters that can each be moved.
 *
 * A letter only takes a transform once it is its own box, and a box of its own loses
 * the kerning it had with its neighbours. So before anything is cut, every letter's
 * place in the uncut word is measured, and afterwards each box is nudged by exactly
 * the kerning it lost. The cut word sits where the uncut one did, to the pixel.
 */

export interface Letter {
  el: HTMLElement;
  char: string;
  /** Position among all the letters of the name. */
  index: number;
  /** Which word of the name it belongs to: 0 for "Beans,", 1 for "Boots" and so on. */
  part: number;
  /** Its box within the name, in em, measured while nothing is moving. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Word {
  el: HTMLElement;
  parts: HTMLElement[];
  letters: Letter[];
  /** Font size of the name in px, kept up to date as the window changes. */
  size: number;
}

export function cut(el: HTMLElement): Word {
  const parts = [...el.querySelectorAll<HTMLElement>(".w")];
  const letters: Letter[] = [];
  const range = document.createRange();

  // A screen reader should hear the name, not a row of single letters.
  el.setAttribute("aria-label", el.textContent?.trim() ?? "");

  for (const [part, holder] of parts.entries()) {
    const text = holder.textContent ?? "";
    const node = holder.firstChild;
    if (!node || node.nodeType !== Node.TEXT_NODE) continue;

    // How far each letter advances while it is still part of the word.
    const lefts = [...text].map((_, i) => {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      return range.getBoundingClientRect().left;
    });
    range.setStart(node, 0);
    range.setEnd(node, text.length);
    const right = range.getBoundingClientRect().right;

    holder.textContent = "";
    holder.setAttribute("aria-hidden", "true");
    const spans = [...text].map((char) => {
      const span = document.createElement("span");
      span.className = "ch";
      const glyph = document.createElement("span");
      glyph.className = "g";
      glyph.textContent = char;
      span.append(glyph);
      holder.append(span);
      return span;
    });

    const size = drawn(holder);
    spans.forEach((span, i) => {
      const advance = (lefts[i + 1] ?? right) - lefts[i]!;
      const kerning = advance - span.getBoundingClientRect().width;
      if (Math.abs(kerning) > 0.01) span.style.marginRight = `${(kerning / size).toFixed(4)}em`;
      letters.push({ el: span, char: text[i]!, index: letters.length, part, x: 0, y: 0, w: 0, h: 0 });
    });
  }

  const word: Word = { el, parts, letters, size: 16 };
  measure(word);

  // The names are sized by the window, and the long one wraps on a phone.
  let waiting = 0;
  new ResizeObserver(() => {
    window.clearTimeout(waiting);
    waiting = window.setTimeout(() => measure(word), 150);
  }).observe(el);

  return word;
}

/**
 * How big an em of a name is on the screen, in px. A name can be drawn smaller than it is
 * set: Blumey is, inside its button.
 */
function drawn(holder: HTMLElement): number {
  const { fontSize, scale } = getComputedStyle(holder);
  return parseFloat(fontSize) * (parseFloat(scale) || 1);
}

/**
 * How far the baseline sits above the bottom of a name's line, in em.
 *
 * The stylesheet has a figure for this, worked out from the typeface, and it is right
 * to within a pixel. But a browser rounds a font's ascent and its leading to whole
 * pixels before it places the line, differently at every size, and a rule that is
 * meant to sit on the baseline shows a pixel. So the page asks the browser where it
 * actually put it, by setting something down on the baseline and looking.
 */
export function baseline(holder: HTMLElement): number {
  const probe = document.createElement("span");
  probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
  holder.append(probe);
  const style = getComputedStyle(holder);
  const floor = holder.getBoundingClientRect().bottom - parseFloat(style.paddingBottom);
  const height = floor - probe.getBoundingClientRect().bottom;
  probe.remove();
  return height / drawn(holder);
}

/** Record where every letter sits. Only meaningful while the letters are at rest. */
export function measure(word: Word) {
  const box = word.el.getBoundingClientRect();
  word.size = parseFloat(getComputedStyle(word.el).fontSize);
  const holder = word.parts[0];
  if (holder) word.el.style.setProperty("--baseline", `${baseline(holder).toFixed(4)}em`);
  for (const letter of word.letters) {
    const transform = letter.el.style.transform;
    letter.el.style.transform = "none";
    const own = letter.el.getBoundingClientRect();
    letter.el.style.transform = transform;
    letter.x = (own.left - box.left) / word.size;
    letter.y = (own.top - box.top) / word.size;
    letter.w = own.width / word.size;
    letter.h = own.height / word.size;
  }
}

/** The letter under a point given in em from the name's top left corner, if there is one. */
export function letterAt(word: Word, x: number, y: number): Letter | undefined {
  return word.letters.find(
    (letter) => x >= letter.x && x < letter.x + letter.w && y >= letter.y - 0.1 && y < letter.y + letter.h + 0.1,
  );
}
