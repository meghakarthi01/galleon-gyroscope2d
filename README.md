# G1634 – Galleon Gyroscope

A small, dependency-free HTML5 Canvas game scaffold.

## Run locally

Serve this directory with any static HTTP server, then open its URL in a modern
browser. ES modules are loaded by `index.html`, so opening the file directly may
not work in browsers that restrict local module requests.

## Structure

- `index.html` – document shell and accessible canvas
- `css/game.css` – responsive page and canvas presentation
- `js/config.js` – logical screen dimensions and game settings
- `js/game-loop.js` – animation-frame loop with capped frame delta
- `js/game.js` – canvas setup, resize handling, update and render entry points
- `js/main.js` – application bootstrap
