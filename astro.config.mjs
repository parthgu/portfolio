// @ts-check
import { defineConfig, fontProviders } from "astro/config";

export default defineConfig({
  // The apex domain redirects here, so this is the address search engines should keep.
  site: "https://www.parthgupta.dev",

  // One page, one stylesheet: put it in the HTML and save the request.
  build: { inlineStylesheets: "always" },

  // The toolbar sits over the bottom of the page, which is where the footer is.
  devToolbar: { enabled: false },

  // The whole site is set in one family. Both files carry the optical-size axis as
  // well as weight, which is what makes the big names sharp and the small text sturdy.
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Newsreader",
      cssVariable: "--font-newsreader",
      fallbacks: ["Iowan Old Style", "Georgia", "serif"],
      options: {
        variants: [
          {
            weight: "200 800",
            style: "normal",
            src: ["./src/assets/fonts/Newsreader-roman.woff2"],
          },
          {
            weight: "200 800",
            style: "italic",
            src: ["./src/assets/fonts/Newsreader-italic.woff2"],
          },
        ],
      },
    },
  ],
});
