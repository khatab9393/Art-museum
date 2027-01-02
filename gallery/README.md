# 100 Masterpieces

A bilingual (Turkish / English) digital art gallery of 100 public domain masterpieces from
The Metropolitan Museum of Art. Each work has its own page with a short story, catalogue details
and close-up photographs. You can browse the collection as an endless grid, a searchable list
or a full-screen WebGL gallery.

![The endless grid](docs/media/grid.jpg)

| Drag the grid | Open a work | Hover the list |
| --- | --- | --- |
| ![Dragging the grid](docs/media/grid-drag.webp) | ![Opening an artwork from the grid](docs/media/open-artwork.webp) | ![List with picture preview](docs/media/list-hover.webp) |

## Highlights

- **Endless grid.** 100 works laid out in a staggered grid that wraps in every direction. You can drag it or scroll it,
  and it follows keyboard focus. Movement is smoothed and has parallax, and its opening reveal grows out from the centre.
- **Artwork pages.** A two-paragraph story, title, artist, date, gallery number, medium, size and credit line.
  The page also has at least four photographs (the whole work plus close-ups chosen by hand) and a strip linking to every other work.
- **List.** Every title on one page, with a picture preview on hover, category filters and search.
- **WebGL gallery.** A full-screen slideshow drawn with three.js and custom shaders. It loads sharp images on demand
  and shows blurred placeholders until they arrive.
- **Search that understands Turkish.** It ignores case, accents and the dotted/dotless i, puts word-start matches first
  and falls back to fuzzy search (Fuse.js).
- **Two languages.** Turkish lives at the root and English under `/en`. The language switch keeps you on the same page,
  and every text, artist name and credit line exists in both languages.
- **Link previews.** Every page is also built as its own HTML file with a title, description and picture, so shared
  links show a proper preview in messaging apps.
- **Phone friendly and accessible.** Touch gestures, a full-screen menu, real links and buttons, keyboard focus,
  and `prefers-reduced-motion` support.

## Screenshots

| Artwork page | Story and close-ups |
| --- | --- |
| ![Artwork page](docs/media/artwork.jpg) | ![Story and close-ups](docs/media/artwork-story.jpg) |
| **WebGL gallery** | **List** |
| ![WebGL gallery](docs/media/gallery.jpg) | ![List](docs/media/list.jpg) |
| **About the project** | **English version** |
| ![About page](docs/media/about.jpg) | ![English artwork page](docs/media/english.jpg) |

| Phone: grid | Phone: artwork | Phone: menu |
| --- | --- | --- |
| ![Grid on a phone](docs/media/phone-grid.jpg) | ![Artwork on a phone](docs/media/phone-artwork.jpg) | ![Menu on a phone](docs/media/phone-menu.jpg) |

## Tech stack

| Area | Choice |
| --- | --- |
| Build | [Vite](https://vite.dev/) 8, plain ES modules, no framework |
| Motion | [GSAP](https://gsap.com/) (timelines, ScrollTrigger, SplitText) and [Lenis](https://lenis.darkroom.engineering/) smooth scrolling |
| 3D | [three.js](https://threejs.org/), loaded only on the gallery page |
| Search | [Fuse.js](https://www.fusejs.io/) |
| Type | JetBrains Mono through `@fontsource`, served from the site itself |
| Images | [sharp](https://sharp.pixelplumbing.com/) turns the museum's originals into WebP thumbnails, crops and close-ups |
| Tests | Node's built-in test runner, plus a browser walkthrough driven by Playwright |

The site needs no back end. `npm run build` produces a folder of static files.

## Getting started

Requires Node.js 20.19 or newer. Run every command inside the `gallery/` folder.

```bash
cd gallery
npm install
npm run dev            # development server on http://localhost:5173
npm run build          # production build in dist/
npm run preview        # serve the production build
npm test               # content and logic tests
npm run test:browser   # builds the site and walks through it in the installed Chrome
```

## How it works

```
content/*.mjs  ──┐
                 ├──  npm run artworks  ──>  src/data/artworks.json
The Met API  ────┘                           public/art/<object id>/*.webp
                                                    │
                                   src/ (Vite)  <───┘  ──>  npm run build  ──>  dist/
```

1. **Content** (`content/`) is the editorial source: which works appear, in what order, their categories, titles,
   stories, image recipes and Turkish wording.
2. **`scripts/build-artworks.mjs`** reads that content and fetches each record from The Met's open access API.
   It checks that the work is public domain and makes all the pictures. It then writes one JSON file for the app.
   API records and original photographs are cached in `.cache/`, so later runs work offline.
3. **The app** (`src/`) is a small single-page application. `src/main.js` routes between pages with the History API.
   Each page mounts itself and returns a `destroy()` and an optional `leave()` animation.
4. **`scripts/share-pages.mjs`** is a Vite plugin. After the build it writes one HTML file per page with that page's
   language, title and preview tags.

## Project structure

```
content/             editorial content: the only place to edit works
  index.mjs          which works are shown and in what order (Met object IDs)
  part-*.mjs         category, date, medium, titles and stories, Turkish and English
  images.mjs         extra photographs, close-ups, crops and thumbnail focus
  artists.mjs        how artist names are written in each language
  credits.mjs        Turkish wording of the museum's credit lines
scripts/             content pipeline and the link-preview build plugin
src/
  main.js            router and page transitions
  i18n.js            interface texts, categories, page addresses
  pages/             grid (home), list, gallery, artwork, about
  components/        header, menu, footer, filters
  lib/               grid motion, opening titles, WebGL gallery, search, scrolling, state
  styles/main.css    all styles
public/art/          generated pictures (WebP)
tests/               unit tests and the browser walkthrough
docs/media/          screenshots and clips used in this file
```

## Editing the collection

After any change in `content/`, run `npm run artworks`.

To swap a work:

1. Find it on metmuseum.org. The number at the end of its address is the object ID, and the work must be marked "Public Domain".
2. Replace the old ID in `content/index.mjs`. Then add an entry for it in a `content/part-*.mjs` file and in `content/images.mjs`
   (`{ details: [[0.5, 0.5, 0.5]] }` is enough to start).
3. Run `npm run artworks`. The accession number, credit line, size and gallery number come from the museum's API.
   If the credit line is new, the script asks for its Turkish wording in `content/credits.mjs`.

To remake the pictures of one work after editing its recipe, run `npm run artworks -- 436535`.

An entry looks like this. `artist`, `size`, `dateEn` and `mediumEn` are optional and override the museum's data:

```js
436535: {
  cat: 'landscape',
  date: '1889',
  medium: 'Tuval üzerine yağlıboya',
  tr: ['Full title', 'Short title', 'First paragraph', 'Second paragraph'],
  en: ['Full title', 'Short title', 'First paragraph', 'Second paragraph'],
},
```

Interface texts, categories and the about page are in `src/i18n.js`.

## Testing

- `npm test` checks the content and the logic. It confirms that the generated data matches the content files,
  that every work is complete in both languages, that every picture exists and that credit lines are translated.
  It also checks routing in both languages, search (accents and the Turkish i), the grid layout and size parsing.
- `npm run test:browser` builds the site and drives the installed Chrome through it:
  - opening titles, dragging the grid, opening and closing a work, filters, search, the list, the WebGL gallery,
    the language switch, the about page, unknown addresses and link previews;
  - a phone-sized pass and a reduced-motion pass.

  It fails on any console error or failed request. Set `SITE_URL` to test a deployed copy,
  or `SHOTS=<folder>` to save screenshots.

## Deployment

`dist/` can be served by any static host. Each page already has its own HTML file. Hosts that support
`_redirects` (Netlify, Cloudflare Pages) send unknown addresses to the app and show its 404 page.
For other hosts, add a fallback to `index.html`.

## Credits

- Images and catalogue data: [The Met Open Access](https://www.metmuseum.org/hubs/open-access), CC0. Only works
  the museum marks as public domain are used. Stories were written for this project.
- Font: JetBrains Mono, SIL Open Font License.
- Interface design inspired by [197historiasilustradas.com](https://www.197historiasilustradas.com/).
- This is an independent project with no link to The Metropolitan Museum of Art.
