# wabbilly.com

Billy Buteau's personal website, served by GitHub Pages from the `main` branch.

Built from the "Personal website dev tool"; edit there and rebuild rather than changing `index.html` by hand.

## Kept only here, carry over on a rebuild

The dev tool holds the page itself, not its `<head>`. On a rebuild keep these in `index.html`:

- `viewport-fit=cover` in the viewport tag (the page pads itself for the notch and home indicator)
- the `html`/`body` background style (dark behind the bar, island blue above it while the page loads)
- the title, description, share picture and icons
