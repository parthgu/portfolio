/**
 * Every word on the site lives in this file. Change the page by changing this.
 */

export const person = {
  name: "Parth Gupta",
  role: "Software Engineer",
  email: "parthgu02@gmail.com",
  url: "https://www.parthgupta.dev",
  github: "https://github.com/parthgu",
  linkedin: "https://www.linkedin.com/in/parthgu",
} as const;

export const intro = {
  /** The line search engines and link previews show. */
  description:
    "Parth Gupta is a software engineer at Capital One, previously at Meta. This site shows some of what he has built.",
  /** The line under the name on the link preview (public/og.png, drawn by `npm run card`). */
  card: "Software engineer at Capital\u00a0One, previously at Meta.",
  /**
   * The opening, in two parts: what I do, then a pointer to what is below.
   *
   * Three things to keep when rewriting it. It states facts (where I work and on what)
   * and says nothing about what I like or what I am like: that reads as corny. It does
   * not say what kind of engineer I am or what kind of thing I build: that boxes me in,
   * and the work below shows the range better than a sentence can. And it does not name
   * or count the projects, so it never grows as they are added. About five lines on a
   * laptop is right: enough to say something, not enough to be a wall.
   *
   * A job named here by its `org` (see `experience` below) is marked on the page and
   * tied to its note in the margin, with nothing to do here: the page finds the name.
   *
   * (\u00a0 is a space a line cannot break at. It keeps "Capital One" in one piece.)
   */
  lead: [
    "I’m a software engineer at Capital\u00a0One, where I work on the payment and data systems behind its secured card. Before that I was at Meta, building the platforms its AI training data is labeled on.",
    "Below is some of what I’ve built outside of work.",
  ],
} as const;

/**
 * The projects, in the order they should appear.
 *
 * Every project is a note in the margin beside the work: its name, its year and one
 * line. That list is the part of the page that is meant to grow, so a new project needs
 * only the first four fields here.
 *
 * A few are `featured` as well. Their names are set big beside the list, and each acts
 * out the thing it names. Keep that to about seven: the big names are meant to fit on one
 * screen, and a behaviour has to be written by hand.
 */
export interface Project {
  name: string;
  /** Where the name goes when it is clicked. */
  href: string;
  /** A year or two. */
  when: string;
  /** One short line. The name does the showing; this only says what the thing is. */
  blurb: string;

  /** Set big as well. Leave it out and the project is only its note in the list. */
  featured?: boolean;
  /**
   * Which behaviour the big name has, from src/scripts/words. A featured project
   * with no behaviour there is simply set in type.
   */
  id?: string;
  /** What it is made with, shown small under the one line. */
  made?: string;
  /** Other places to go, shown after that. One that only repeats `href` is left out. */
  links?: { label: string; href: string }[];
  /**
   * A picture of it, which floats beside the pointer while its note is pointed at: a
   * 16:9 file in src/assets/shots, about 1440px wide, and a line saying what it shows.
   */
  shot?: { file: string; alt: string };
}

export const projects: Project[] = [
  {
    featured: true,
    id: "notepal",
    name: "NotePal",
    href: "https://mynotepal.ai",
    when: "2024 – now",
    blurb: "An AI notebook that turns notes into flashcards and quizzes.",
    made: "Next.js, TypeScript, Firebase, OpenAI, Stripe",
    links: [{ label: "mynotepal.ai", href: "https://mynotepal.ai" }],
    shot: {
      file: "notepal.jpg",
      alt: "NotePal’s home page: The notebook that studies with you.",
    },
  },
  {
    featured: true,
    id: "throwback",
    // The space is one a line cannot break at. The name turns into a button, which has to be in one piece.
    name: "Throwback\u00a0UI",
    href: "https://throwbackui.com",
    when: "2026",
    blurb: "Retro-style React components, from npm or the shadcn CLI.",
    made: "TypeScript, Base UI, Tailwind CSS",
    links: [
      { label: "throwbackui.com", href: "https://throwbackui.com" },
      { label: "GitHub", href: "https://github.com/parthgu/throwbackui" },
      { label: "npm", href: "https://www.npmjs.com/package/@throwbackui/react" },
    ],
    shot: {
      file: "throwback.jpg",
      alt: "Throwback UI’s home page: Retro-style React components, with the last word on a glossy blue button.",
    },
  },
  {
    featured: true,
    id: "blumey",
    name: "Blumey",
    href: "https://blumey.app",
    when: "2026",
    blurb: "A moving wallpaper for your Mac, grown from a word.",
    made: "Swift, SwiftUI, Metal",
    links: [
      { label: "blumey.app", href: "https://blumey.app" },
      { label: "GitHub", href: "https://github.com/parthgu/blumey" },
    ],
    shot: {
      file: "blumey.jpg",
      alt: "Blumey’s home page: a moving wallpaper for your mac, above a MacBook with a flowing gradient on its screen.",
    },
  },
  {
    featured: true,
    id: "graditar",
    name: "Graditar",
    href: "https://graditar.dev",
    when: "2026",
    blurb: "Gradient avatars from a seed, as plain CSS, in about 2 kB.",
    made: "TypeScript, published on npm",
    links: [
      { label: "graditar.dev", href: "https://graditar.dev" },
      { label: "GitHub", href: "https://github.com/parthgu/graditar" },
      { label: "npm", href: "https://www.npmjs.com/package/graditar" },
    ],
    shot: {
      file: "graditar.jpg",
      alt: "Graditar’s home page: Beautiful deterministic gradient avatars, with one below a box to try a seed in.",
    },
  },
  {
    featured: true,
    id: "garage",
    name: "Garage",
    href: "https://garage-amber-nine.vercel.app",
    when: "2026",
    blurb: "Cars in 3D to orbit, pull apart, and watch the air go over.",
    made: "Next.js, React Three Fiber, GSAP",
    links: [
      { label: "Open the garage", href: "https://garage-amber-nine.vercel.app" },
      { label: "GitHub", href: "https://github.com/parthgu/garage" },
    ],
    shot: {
      file: "garage.jpg",
      alt: "The front of a black BMW M4 in profile, before a giant M4.",
    },
  },
  {
    featured: true,
    id: "facey",
    name: "Facey",
    href: "https://parthgu.github.io/facey/",
    when: "2026",
    blurb: "Camera filters that follow your expression, in the browser.",
    made: "TypeScript, MediaPipe, Canvas",
    links: [
      { label: "Try it", href: "https://parthgu.github.io/facey/" },
      { label: "GitHub", href: "https://github.com/parthgu/facey" },
    ],
    shot: {
      file: "facey.jpg",
      alt: "Facey’s start screen: Make a face. Get a filter.",
    },
  },
  {
    featured: true,
    id: "beans",
    name: "Beans, Boots & Blaze",
    href: "https://beansbootsblaze.com",
    when: "2026",
    blurb: "A website for three dogs: a voxel park, and every photo of them.",
    made: "Next.js, three.js",
    links: [
      { label: "beansbootsblaze.com", href: "https://beansbootsblaze.com" },
      { label: "GitHub", href: "https://github.com/parthgu/beansbootsblaze" },
    ],
    shot: {
      file: "beans.jpg",
      alt: "A voxel dog park with three dogs, a kennel and an agility course.",
    },
  },
];

export interface Post {
  when: string;
  org: string;
  href: string;
  role: string;
  /** One line, or nothing. */
  note?: string;
}

export const experience: Post[] = [
  {
    when: "2026 – now",
    org: "Capital One",
    href: "https://www.capitalone.com",
    role: "Software Engineer",
    note: "Modernizing core payment and data systems for the $400M+ Secured Card business.",
  },
  {
    when: "2025 – 26",
    org: "Meta",
    href: "https://www.meta.com",
    role: "Software Engineer, contract",
    note: "Built labeling platforms used by 200,000+ labelers for Meta’s AI training data.",
  },
  {
    when: "2025",
    org: "Costco IT",
    href: "https://www.costco.com",
    role: "Software Engineer Intern",
    note: "Modernized shopping in the Costco iOS app with SwiftUI.",
  },
  {
    when: "2024",
    org: "Infogain",
    href: "https://www.infogain.com",
    role: "Software Engineer Intern",
    note: "Prototyped SwiftUI screens for the Costco app.",
  },
  {
    when: "2023",
    org: "Infogain",
    href: "https://www.infogain.com",
    role: "Cloud Intern",
    note: "Set up Azure environments for automated test runs.",
  },
  {
    when: "2021 – 24",
    org: "University of Washington",
    href: "https://www.washington.edu",
    role: "B.S. Computer Science",
  },
];
