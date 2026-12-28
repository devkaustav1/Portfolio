# Kaustav Dev, portfolio

One page that starts with a fall: out of a spreadsheet, past the office towers, into a folder, and down onto a toy town.
Everything that moves in it is drawn live. Built with React, TypeScript, GSAP and Vite, without a 3D library.

![The first screen](public/preview.jpg)

## Running it

Needs Node 20 or newer.

```
npm install
npm run dev      # http://localhost:5173
npm test         # the falls frame by frame, the scroll distances, and every picture, film and sound
npm run build    # writes dist/
npm run serve    # shows dist/ on http://localhost:4173, packed and cached as on a good host
```

## Putting it online

The site is made for Vercel: import the repository, build with `npm run build`, publish `dist`, and set `SITE_URL` to
`https://devkaustav.in`. Every push to `main` then goes online by itself.

Elsewhere: upload `dist/`, or connect the folder to Netlify, Vercel or Cloudflare Pages with `npm run build` and `dist`.

- **Security.** `node tools/security.mjs` writes the security headers into the settings of every host. It has to run again after a script inside an HTML page was changed; a test says so.
- **Soft snapping.** `src/core/stops.ts` has the places where scrolling comes to rest, and how close the page must run out to settle there. Scrolling itself is never held back.
- **Address.** Link previews need the full address of the site: `SITE_URL=https://example.com npm run build`.
  Netlify and Vercel tell the build by themselves.
- **Packing.** Next to every text file the build puts a Brotli and a gzip copy. Netlify, Vercel and Cloudflare pack files
  themselves and ignore them. Apache and LiteSpeed (most shared hosting) use them through `.htaccess`. For nginx:
  `brotli_static on; gzip_static on; error_page 404 /404.html;`
- **Caching.** Files in `static/` have a fingerprint in their names and are kept for a year, pictures and films for a week,
  the pages themselves are always checked. The same rules are in `public/_headers`, `public/.htaccess` and `vercel.json`.

## Where things are

```
public/            what goes online as it is
  assets/audio       music and sounds, as Opus and as MP3
  assets/ducks       the short films in the menu
  assets/work        pictures and films of the eight projects
  contact            the character, cut into parts
  projects           the finished websites and apps of the projects
prototypes/        the readable source of those (public/projects has the bundled scripts)
src/
  components         the sections, the menu, the loader's timing and the cursor
  config             distances, speeds, and the address and links in site.ts
  core               sound, scrolling, the loader's drawings and what the sections share
  stage              the painter: solid shapes on the graphics card, with an ordinary canvas as a fallback
  landing, closing   the first screen and the footer
  film               both falls
  about              his story in three panels, each of them a game
  skills, services   what is drawn in those sections
  work               covers, project pages and the way from one to the other; the texts are in studies.json
  styles             one stylesheet for each section
tests/             the falls frame by frame, the scroll distances, the games, and every picture, film and sound
tools/             what the drawings and sounds are made with, see tools/README.md
```

A few places to start: `src/config/motion.ts` (how long every scene is), `src/core/openers.ts` and `src/core/leap.ts` (what closes
over the page between two sections, and what happens to him), `src/about/game.ts` (the games).

## Whose is what

The code, drawings and texts are by Kaustav Dev; all rights reserved. Aloud, Smallacre, Budge, Nao, Loads and Unhold are invented
brands, made as personal projects. Typefaces are under the SIL Open Font License (texts beside the files), recordings are
CC0 or free to use in music (`tools/README.md`).
