# idea-bits

A small showcase of full-bleed animated hero sections with a bottom-right switcher (`< | Name | >`, plus `ArrowLeft`/`ArrowRight` and URL hash routing). Plain HTML, CSS, and JavaScript (Canvas 2D), no build step.

## Heroes

1. **Bloom** (`#bloom`) — Vines grow in from the edges and bloom with leaves and flowers around the headline. Supports light and dark themes.
2. **The Rose** (`#rose`) — A moonlit plum room with sheer billowing curtains, a full moon behind misty clouds, scattered parchment pages with pen and inkwell, a wind-blown candle, and an ink-and-watercolor white rose in a glass flask shedding petals over time.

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
- `heroes/rose/`: `style.css` and `hero.js` for The Rose hero
- `Dockerfile` / `deploy/`: static nginx container deployment

## Adding a Hero

1. Create `heroes/<id>/style.css` (scoped under `.hero-<id>`) and `heroes/<id>/hero.js`.
2. Register it with `window.registerHero({ id, name, title, info, mount(container) { /* return cleanup */ } })`.
3. Add its `<link>` and `<script>` tags to `index.html`, and optionally add a `:root[data-active-hero="<id>"]` block in `css/shell.css` to tune the switcher palette.
