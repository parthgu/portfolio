import { experience, projects, type Project } from "./site";

/**
 * The notes in the margin, made from the jobs and the projects in site.ts.
 *
 * Nothing here is written by hand. A job or a project added to site.ts becomes a note,
 * and the notes are numbered in the order they appear on the page: jobs, then projects.
 */

export interface Note {
  /** What ties a note to the phrase or the big name that goes with it: `note-<id>` on the page. */
  id: string;
  /** The number printed beside it. */
  n: number;
  title: string;
  href?: string;
  when: string;
  /** A job's title, set in italic. */
  role?: string;
  /** The one line. */
  body?: string;
  /** What a project is made with. */
  made?: string;
  /** A project's other links. */
  links: { label: string; href: string }[];
  /** The project it was made from, if it was. */
  project?: Project;
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Two jobs at one company would both be "infogain". The second becomes "infogain-2". */
const taken = new Map<string, number>();
function id(from: string) {
  const base = slug(from) || "note";
  const count = (taken.get(base) ?? 0) + 1;
  taken.set(base, count);
  return count > 1 ? `${base}-${count}` : base;
}

const same = (a: string, b: string) => a.replace(/\/$/, "") === b.replace(/\/$/, "");

export const jobs: Note[] = experience.map((post, i) => ({
  id: id(post.org),
  n: i + 1,
  title: post.org,
  href: post.href,
  when: post.when,
  role: post.role,
  body: post.note,
  links: [],
}));

export const work: Note[] = projects.map((project, i) => ({
  id: id(project.id ?? project.name),
  n: jobs.length + i + 1,
  title: project.name,
  href: project.href,
  when: project.when,
  body: project.blurb,
  made: project.made,
  // The title already goes to the project, so a link that only does the same is left out.
  links: (project.links ?? []).filter((link) => !same(link.href, project.href)),
  project,
}));

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const letter = /[\p{L}\p{N}]/u;

/**
 * A sentence, as HTML, with each job it names turned into a link to that job's note.
 *
 * The link is an ordinary one to the note, so it works with no script; src/scripts/focus.ts
 * is what makes hovering it bring the note forward. A comma or a full stop straight after
 * the name is tucked under the note's number, the way a typesetter would set it.
 *
 * `cited` remembers which notes have a phrase already, so a job named twice across the
 * sentences of the opening is marked only the first time.
 */
export function cite(text: string, cited: Set<string>): string {
  // A space that cannot break is still a space when looking for "Capital One".
  const plain = text.replace(/ /g, " ");
  let html = "";
  let at = 0;

  for (;;) {
    let next: { note: Note; from: number } | undefined;
    for (const note of jobs) {
      if (cited.has(note.id)) continue;
      let from = plain.indexOf(note.title, at);
      // "Meta" inside "Metadata" is not Meta.
      while (from >= 0 && (letter.test(plain[from - 1] ?? "") || letter.test(plain[from + note.title.length] ?? ""))) {
        from = plain.indexOf(note.title, from + 1);
      }
      if (from >= 0 && (!next || from < next.from)) next = { note, from };
    }
    if (!next) break;

    const { note, from } = next;
    let to = from + note.title.length;
    const after = /[,.]/.test(text[to] ?? "") ? text[to]! : "";
    html +=
      escape(text.slice(at, from)) +
      `<a class="ref" href="#note-${note.id}" data-note="${note.id}">` +
      `<span class="ref__phrase">${escape(text.slice(from, to))}</span>` +
      `<sup class="ref__n"><span class="visually-hidden">, note </span>${note.n}</sup></a>`;
    if (after) {
      html += `<span class="ref__after">${after}</span>`;
      to += 1;
    }
    cited.add(note.id);
    at = to;
  }

  return html + escape(text.slice(at));
}
