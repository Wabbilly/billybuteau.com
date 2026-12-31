# wabbilly.com

Billy Buteau's personal website, served by GitHub Pages from the `main` branch.

Built from the "Personal website dev tool"; edit there and rebuild rather than changing `index.html` by hand. A rebuild replaces `index.html` and `a/` only: leave the rest.

## Kept only here, carry over on a rebuild

The dev tool holds the page itself, not its `<head>`. On a rebuild keep these in `index.html`:

- `viewport-fit=cover` in the viewport tag (the page pads itself for the notch and home indicator)
- the `html`/`body` background style (dark behind the bar, island blue above it while the page loads)
- the title, description, share picture and icons
- the links to Wabbaseball: `https://wabbilly.com/wabbaseball/` and `https://wabbilly.com/wabbaseball/play/`
- the link to Bandits: `https://wabbilly.com/bandits/`

## wabbaseball/

The Wabbaseball website and game, built elsewhere and copied in by that project's `scripts/web-publish.mjs`. Do not edit it here. `404.html` also
forgives capitals in its address (`/Wabbaseball`).

## bandits/

The Bandits bar simulator, copied from the Claude artifact "Bandits, one more night" without its `dev/` folder, `UNPACK.txt` and `data/source.png`. The only change here: `index.html` loads three.js from `js/three.module.min.js` instead of a CDN. Do not edit it here.
