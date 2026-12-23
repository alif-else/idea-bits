# idea-bits

A small showcase of full-bleed animated hero sections with a bottom-right switcher (`< | Name | >`, plus `ArrowLeft`/`ArrowRight` and URL hash routing). Plain HTML, CSS, and JavaScript (Canvas 2D and WebGL2), no build step.

## Heroes

1. **Bloom** (`#bloom`) — Vines grow in from the edges and bloom with leaves and flowers around the headline. Supports light and dark themes.
2. **The Rose** (`#rose`) — A dark plum room painted in oils and ink: a white rose in a glass flask, a few written pages with pen and inkwell, a sheer curtain, and a full moon over the rooftops. One slow wind moves all of it, including the light of a candle that stays out of the frame. Each gust takes a petal.

## Run

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
```

## Structure

- `index.html`: shell host and hero script/style imports
- `css/shell.css`: shared reset and adaptive bottom-right hero switcher
- `js/shell.js`: hero registry, hash routing, keyboard navigation, mount/unmount lifecycle
- `heroes/bloom/`: `style.css` and `hero.js` for the Bloom hero
- `heroes/rose/`: `style.css` and `hero.js` for The Rose hero, plus its art
  - `art.js`: the hand-cut painting layers as WebP data URIs, loaded when the hero is first shown. They are inlined because WebGL refuses image files on a page opened from disk.
  - `still-wide.jpg`, `still-tall.jpg`: finished frames shown when WebGL2 is not available
- `Dockerfile` / `deploy/`: static nginx container deployment

## Adding a Hero

1. Create `heroes/<id>/style.css` (scoped under `.hero-<id>`) and `heroes/<id>/hero.js`.
2. Register it with `window.registerHero({ id, name, title, info, mount(container) { /* return cleanup */ } })`.
3. Add its `<link>` and `<script>` tags to `index.html`, and optionally add a `:root[data-active-hero="<id>"]` block in `css/shell.css` to tune the switcher palette.
