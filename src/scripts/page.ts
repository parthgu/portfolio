import { focus } from "./focus";
import { preview } from "./preview";
import { wallpaper } from "./wallpaper";
import { names } from "./words";

/**
 * Everything the page does after it has loaded. None of it is needed to read the page:
 * without scripts the names are type, a phrase in the opening is a link to its note,
 * the theme follows the system, and the address is a link.
 */

focus();
preview();
wallpaper();
names();
lights();
copying();

/** The switch in the footer. Choosing what the system already has goes back to following it. */
function lights() {
  const button = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
  if (!button) return;

  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const dark = () => (root.dataset.theme ? root.dataset.theme === "dark" : system.matches);
  const label = () => {
    button.textContent = dark() ? "Lights on" : "Lights off";
  };

  const set = (to: "light" | "dark") => {
    const same = (to === "dark") === system.matches;
    if (same) delete root.dataset.theme;
    else root.dataset.theme = to;
    try {
      if (same) localStorage.removeItem("theme");
      else localStorage.setItem("theme", to);
    } catch {
      // Private windows may refuse storage. The switch still works until the page is closed.
    }
    label();
  };

  button.hidden = false;
  label();
  system.addEventListener("change", label);
  button.addEventListener("click", () => {
    const to = dark() ? "light" : "dark";
    // Where the browser can, fade from one to the other instead of snapping.
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still && document.startViewTransition) document.startViewTransition(() => set(to));
    else set(to);
  });
}

/** "Copy the address": says so when it has, and selects the address when it cannot. */
function copying() {
  const status = document.querySelector<HTMLElement>("[data-copy-status]");

  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
    const text = button.dataset.copy ?? "";
    const label = button.textContent ?? "";
    let reset = 0;
    button.hidden = false;

    button.addEventListener("click", async () => {
      let said = "Copied";
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const address = document.querySelector("[data-email]");
        if (address) getSelection()?.selectAllChildren(address);
        said = "Selected, ready to copy";
      }
      button.textContent = said;
      if (status) status.textContent = said;
      window.clearTimeout(reset);
      reset = window.setTimeout(() => {
        button.textContent = label;
        if (status) status.textContent = "";
      }, 1800);
    });
  }
}
