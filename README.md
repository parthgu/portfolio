# parthgupta.dev

My portfolio. One page, one typeface, no pictures.

A few projects are featured. Their names are set as large as the page allows, and each
one acts out the thing it names:

| Name | What it does |
| --- | --- |
| NotePal | Sets itself a quiz. The vowels drop out, leaving blanks, and are filled back in. |
| Graditar | Grows its gradient from a seed: the dot of the i. The gradient is Graditar's own, for the seed `graditar`. |
| Garage | Comes apart into an exploded view, with a centre line through the parts and a numbered callout on each. |
| Facey | Has an expression, and it follows the pointer: a smile below the name, a frown above it. |
| Knockdown | Its letters are targets. Each falls flat when the pointer hits it, and they stand up again afterwards. |
| Beans, Boots & Blaze | Each letter hops as the pointer passes and lands in the colour of the dog it belongs to. |

A name performs while the pointer or the keyboard is on it, and once, unprompted, the
first time it is scrolled into view. On a touch screen, where nothing can hover, it
performs again whenever it comes back into view.

Every other project is one thin row in a list under the big names, headed "Also". That
list is the part of the page that grows.

## Running it

Needs Node 22.23 or newer.

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # checks the types, then builds the site into dist/
npm run preview    # serves that build
```

## Changing what it says

Every word on the page is in [`src/data/site.ts`](src/data/site.ts): who I am, the
opening, the projects and the jobs.

The copy is kept short on purpose. The opening runs to about five lines on a laptop,
and a project or a job gets one line: the name does the showing. The opening says who I
am without saying what kind of engineer I am, and it does not name or count the
projects, so it never grows as they are added.

After changing the name or the line under it, run `npm run card` to redraw
`public/og.png`, the picture a link to the site unfolds into. It photographs a small
page with the Chrome already installed on the machine, and the result is committed.

## Adding a project

Add it to `projects` in `src/data/site.ts`. It needs four things: a name, a link, a year
and one line. That puts it in the "Also" list, where it costs the page one thin row, so
there is no limit worth worrying about.

To set a project big instead, give it `featured: true`. Keep the big ones to about six.
Each takes a quarter of a screen, and its behaviour is written by hand:

1. Write `src/scripts/words/<id>.ts` returning an `Act` (see
   [`act.ts`](src/scripts/words/act.ts)) and add it to `acts` in
   [`index.ts`](src/scripts/words/index.ts) under the project's `id`.
2. Anything it needs to look right while it performs goes under "The names" in
   [`src/styles/global.css`](src/styles/global.css), keyed on `[data-word="<id>"]`.

A featured project with no behaviour is simply set big, in type. To retire a big one,
take `featured` off and it drops into the list with nothing else to change.

The big names are sized so the longest fits on one line of a wide screen. A name longer
than "Beans, Boots & Blaze" will wrap, or `--display` in `global.css` can come down.

## Putting it online

`npm run build` writes plain files to `dist/`, which any static host can serve.

The site has been on Vercel, so [`vercel.json`](vercel.json) is set up for that. It
tells Vercel this is an Astro project, whatever the project was set to build before,
and lets browsers keep the typeface and the script for a year: both are named after
their contents, so a changed file is a new address.

## Where things are

| | |
| --- | --- |
| `src/data/site.ts` | The words. Start here. |
| `src/pages/index.astro` | The page: masthead, the work, experience, contact, footer. |
| `src/layouts/Base.astro` | The `<head>`: the typeface, the link preview, the theme before first paint. |
| `src/components/Word.astro` | A project's name as it is sent: plain text that links to the project. |
| `src/components/Mark.astro` | The logo, as it sits beside my name at the top and in the footer. |
| `src/styles/global.css` | Everything visual. Colours and sizes are at the top, the names' behaviour at the bottom. |
| `src/scripts/words/index.ts` | Decides when a name performs: pointer, keyboard, first sight. |
| `src/scripts/words/letters.ts` | Cuts a name into letters without losing its kerning. |
| `src/scripts/words/motion.ts` | The one clock everything moves to, and the spring. |
| `src/scripts/words/<name>.ts` | One file per behaviour. |
| `src/scripts/page.ts` | The light switch in the footer, and "Copy the address". |
| `scripts/card.mjs` | Draws the link preview. |

## How it holds up

- With scripts off the page is complete: the names are type, the theme follows the
  system, the address is a link. Graditar still colours on hover, because that part
  is CSS.
- With "reduce motion" on, nothing is cut into letters and nothing moves. The two names
  that carry colour still show it when touched.
- It follows the system's light or dark setting. "Lights off" in the footer overrides
  it, and choosing what the system already has goes back to following it.
- A screen reader hears each name as a name, not as a row of letters.
- The whole page is one HTML file with its styles inside it, under 5 kB of script, and
  the typeface. There are no images to load because there are none.

## Built with

[Astro](https://astro.build), which turns it into plain files, and
[Graditar](https://graditar.dev) for the gradient inside the name Graditar.

The logo is on trial: "Shared bowl", one bowl with a p hanging from its left side and a
g from its right. It is drawn once in `src/components/Mark.astro`, for the top and the
foot of the page, and again in `public/favicon.svg`, for the browser tab. Swapping in a different
logo means changing those two files. The link preview does not carry it yet.

Set in [Newsreader](https://github.com/productiontype/Newsreader) by Production Type,
under the SIL Open Font License 1.1. The licence is next to the font files in
`src/assets/fonts`.

The code is under the [MIT licence](LICENSE).
