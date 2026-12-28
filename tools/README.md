# Tools

Nothing here runs on the site. These scripts make the files it uses. For the Python ones, in PowerShell:

```powershell
$env:PYTHONPATH = (Resolve-Path '..\.local-render-deps').Path
```

## The falls

`grid-source/` is the original drawing code of the film. The site draws the falls itself, from a translation of it.

```powershell
python tools/translate_film.py    # grid-source -> src/film/film.js
python tools/check_film.py        # compares every frame with the original, stroke by stroke (without the site's own changes)
python tools/export_cameras.py    # the camera that follows him on upright screens (from render_responsive.py) -> src/film/cameras.json
```

## Sound (`tools/sound`)

Real recordings, played and mixed by two scripts. `fetch.py` brings the recordings, `music.py` plays the background music into four
layers (`public/assets/audio/band-*`), `sounds.py` builds every small sound, the wind and the cues of both falls into one file
(`sounds`, places in `src/core/sounds.json`). Each is written as Opus (`.webm`), and as `.mp3` for browsers that cannot play that.
On the site, `src/core/controls.ts` says which control makes which sound, `src/core/soundscape.ts` how the music is mixed in each section,
and `src/core/effects.ts` plays the sounds. They need NumPy and ffmpeg (`FFMPEG` holds its path if it is not on the PATH).

```powershell
python tools/sound/fetch.py
python tools/sound/music.py mix.wav   # mix.wav, to listen to all four layers together, is optional
python tools/sound/sounds.py
```

A change to the length or tempo in `music.py` also has to go into `LENGTH` in `src/core/music.ts`.

Sources: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums)
and [Meatbass](https://github.com/sfzinstruments/karoryfer.meatbass) (all CC0). The electric piano in the music is
[jRhodes3c](https://github.com/sfzinstruments/jlearman.jRhodes3c) by Jeff Learman: free to use in music; passing on its samples themselves
needs credit (CC BY 4.0). None of the single sounds use it, so nothing on the site has to be credited.

## The menu

`about_duck.mjs` draws the short film beside About (`public/assets/ducks/5.*`).

`stickers.mjs` draws the toys of the first loader into `index.html`. `security.mjs` has to run after it.

## The finished site

`production.mjs` is the part of the build that packs files with Brotli and gzip and prepares the link preview (`vite.config.ts`).
`words.mjs` takes what the site says out of its own files, for search engines and visitors without JavaScript: plain text, link cards, sitemap, `llms.txt`.
`dates.mjs` notes the day on which a project's website changed, for the sitemap. Run it after changing one.
`serve.mjs` serves a finished build the way a good host does: `npm run serve`.
