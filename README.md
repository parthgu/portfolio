# parthgupta.dev

My portfolio. One page, one typeface, and no pictures until you point at a project.

The page is three rows, each built the same way: something set large on the left, and
its details kept small in the margin on the right, as numbered notes. The opening has
the jobs beside it, the big names have the projects, and the last sentence has the ways
to get in touch.

Point at anything that has a note (a company named in the opening, a big name, a note
itself) and the two come forward together while the rest of the page steps back.
Point at a project's note and its picture appears beside the pointer and follows it, a
moment behind, as if on a spring. The picture is laid over the page, so nothing in the
list moves to make room for it.

A few projects are featured. Their names are set large beside the list, and each one
acts out the thing it names:

| Name | What it does |
| --- | --- |
| NotePal | Sets itself a quiz. The vowels drop out, leaving blanks, and are filled back in. |
| Throwback UI | Turns into the blue button from its site's headline, as if it were made of jelly. A blob of gel swells out of the middle of the name and wobbles, the letters bounce with it and change into the site's typeface, and the name shrinks to fit inside. |
| Blumey | Puts its wallpaper behind the page. The page opens around the name, soft at the edge and in waves, until the app's own picture for the word `indigo` fills the window, and closes over it again. |
| Graditar | Grows its gradient from a seed: the point where the pointer first touched it, or the dot of the i when nothing is pointing at it. The gradient is Graditar's own, for the seed `graditar`. |
| Garage | Comes apart into an exploded view, with a centre line through the parts and a numbered callout on each. |
| Facey | Has an expression, and it follows the pointer: a smile below the name, a frown above it. |
| Beans, Boots & Blaze | Each letter hops as the pointer passes and lands in the colour of the dog it belongs to. |

A name performs while the pointer or the keyboard is on it, or on its note, and once,
unprompted, the first time it is scrolled into view. On a touch
screen, where nothing can hover, it performs again whenever it comes back into view,
and a tap on a note does what pointing at it would, and holds until the next tap.

Every project, featured or not, is a note in the list beside the names: its name, its
year, one line, and what it is made with. That list is the part of the page that
grows. The names stay where they are while it scrolls past.

## Running it

Needs Node 24, the version Vercel builds it with. `package.json` pins it, so the two
cannot drift apart.

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # checks the types, then builds the site into dist/
npm run preview    # serves that build
```

## Changing what it says

Every word on the page is in [`src/data/site.ts`](src/data/site.ts): who I am, the
opening, the projects and the jobs. A job named in the opening is tied to its note
automatically: the page looks for each `org` in the sentence.

The copy is kept short on purpose. The opening runs to about five lines on a laptop,
and a project or a job gets one line: the name does the showing. The opening says who I
am without saying what kind of engineer I am, and it does not name or count the
projects, so it never grows as they are added.

After changing the name or the line under it, run `npm run card` to redraw
`public/og.png`, the picture a link to the site unfolds into. It photographs a small
page with the Chrome already installed on the machine, and the result is committed.

## Adding a project

Add it to `projects` in `src/data/site.ts`. It needs four things: a name, a link, a year
and one line. That puts it in the list in the margin, where it costs the page a note two
or three lines tall, so there is no limit worth worrying about.

Three more things are optional. `made` (what it is built with) and `links` (GitHub and
the like) are a third line of the note. `shot` is the picture that floats beside the
pointer: a 16:9 file in `src/assets/shots`, about 1440px wide, with a line saying what
it shows. A project with no picture simply has none.

To set a project's name big as well, give it `featured: true`. Keep the big ones to
about seven. They are meant to fit on one screen together, and a behaviour is written by
hand:

1. Write `src/scripts/words/<id>.ts` returning an `Act` (see
   [`act.ts`](src/scripts/words/act.ts)) and add it to `acts` in
   [`index.ts`](src/scripts/words/index.ts) under the project's `id`.
2. Anything it needs to look right while it performs goes under "The names" in
   [`src/styles/global.css`](src/styles/global.css), keyed on `[data-word="<id>"]`.

A featured project with no behaviour is simply set big, in type. To retire a big one,
take `featured` off and only its note is left, with nothing else to change.

The big names are sized so the longest fits its column on one line. A name longer than
"Beans, Boots & Blaze" will wrap, or `--display` in `global.css` can come down. On a phone
that one wraps, and the size is what lets "Throwback UI" have a line to itself: its space
is one a line cannot break at, because a button has to be in one piece.

## Putting it online

`npm run build` writes plain files to `dist/`, which any static host can serve.

The site is on Vercel, and a push to `main` goes live. [`vercel.json`](vercel.json)
lets browsers keep the typeface and the script for a year: both are named after their
contents, so a changed file is a new address.

## Where things are

| | |
| --- | --- |
| `src/data/site.ts` | The words. Start here. |
| `src/data/notes.ts` | Turns the jobs and projects into the numbered notes, and marks the jobs the opening names. |
| `src/pages/index.astro` | The page: masthead, the three rows, footer. |
| `src/layouts/Base.astro` | The `<head>`: the typeface, the link preview, the theme before first paint. |
| `src/components/Note.astro` | One note in the margin. |
| `src/components/Preview.astro` | The picture that floats beside the pointer, one layer per project. |
| `src/components/Word.astro` | A project's name as it is sent: plain text that links to the project. |
| `src/components/Mark.astro` | The logo, as it sits beside my name at the top and in the footer. |
| `src/assets/shots` | The projects' pictures. |
| `src/styles/global.css` | Everything visual. Colours and sizes are at the top, the names' behaviour at the bottom. |
| `src/scripts/focus.ts` | Brings a note and what it belongs to forward, and lets the rest step back. |
| `src/scripts/preview.ts` | Shows a project's picture beside the pointer and has it follow, on a spring. |
| `src/scripts/words/index.ts` | Decides when a name performs: pointer, keyboard, first sight. |
| `src/scripts/words/letters.ts` | Cuts a name into letters without losing its kerning. |
| `src/scripts/words/motion.ts` | The one clock everything moves to, and the spring. |
| `src/scripts/words/<name>.ts` | One file per behaviour. |
| `src/scripts/wallpaper` | Blumey's wallpaper: the opening in the page (`index.ts`), and the picture itself, drawn with WebGL the way the app draws it. |
| `src/scripts/page.ts` | The light switch in the footer, and "Copy the address". |
| `scripts/card.mjs` | Draws the link preview. |

## How it holds up

- With scripts off the page is complete: the names are type, a company in the opening
  is a link to its note, the theme follows the system, the address is a link. Graditar
  still colours on hover, because that part is CSS. The pictures need scripts, so
  there are none.
- With "reduce motion" on, nothing is cut into letters and nothing moves. Things still
  come forward and step back, at once instead of fading, and a project's picture
  stands still beside its note instead of following the pointer. The two names that
  carry colour still show it when touched, Throwback UI is a button at once, and Blumey's
  wallpaper is there at once and stands still.
- By keyboard, Tab reaches every phrase, name and note, and each comes forward as it is
  reached. A mouse left lying on the page does not count until it is used again. Escape
  lets go of one that was pinned with a tap. A click with a mouse pins nothing.
- It follows the system's light or dark setting. "Lights off" in the footer overrides
  it, and choosing what the system already has goes back to following it.
- A screen reader hears each name as a name, not as a row of letters.
- The whole page is one HTML file with its styles inside it, about 7 kB of script once
  compressed, and the typeface. What draws Blumey's wallpaper is another 6 kB, fetched
  once the page has loaded, and without WebGL Blumey comes forward as any other name
  does. The pictures are not fetched until a mouse moves, so a phone never loads them.

## Built with

[Astro](https://astro.build), which turns it into plain files, and
[Graditar](https://graditar.dev) for the gradient inside the name Graditar.

The logo is "Seated": one ring with a p's stem hanging from its left side and a g's tail
from its right. It is drawn once in `src/components/Mark.astro`, for the top and the
foot of the page, where its frame is cut to its ink so that the whole of it can be
centred on the words beside it, and again in `public/favicon.svg`, in a square frame,
for the browser tab. Changing the logo means changing those two files, and raising the
`?v=` on the icon's link in `src/layouts/Base.astro` so that browsers fetch the new
one. The link preview does not carry it yet.

Set in [Newsreader](https://github.com/productiontype/Newsreader) by Production Type,
under the SIL Open Font License 1.1. The name of Throwback UI turns into
[Figtree](https://github.com/erikdkennedy/figtree), its site's typeface, under the same
licence. That file has only the letters in the name, at one weight, so it is about 1 kB. The
licences are next to the font files in `src/assets/fonts`.

The code is under the [MIT licence](LICENSE).
