import { glimpse } from "../wallpaper";
import type { Act } from "./act";

/**
 * Blumey is a moving wallpaper grown from a word, so its name has one behind it: the page
 * opens around the name, like something poured, until the whole of the wallpaper shows.
 *
 * All of that is in src/scripts/wallpaper, which answers to the name, its note and the
 * keyboard by itself. What is left for this file is the first time the name comes into
 * view, when the page opens a little around it and closes again.
 */
export function blumey(): Act {
  return { show: glimpse };
}
