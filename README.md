# G1634 – Galleon Gyroscope

A small, dependency-free HTML5 Canvas game scaffold with an animated pirate-themed main menu.

## Run locally

Serve this directory with any static HTTP server, then open its URL in a modern
browser. ES modules are loaded by `index.html`, so opening the file directly may
not work in browsers that restrict local module requests.

## Structure

- `index.html` – document shell and accessible canvas
- `css/game.css` – responsive page and canvas presentation
- `js/config.js` – logical screen dimensions and game settings
- `js/game-loop.js` – animation-frame loop with capped frame delta
- `js/game.js` – canvas setup, animated underwater scene, and resize handling
- `js/main.js` – application bootstrap, menu navigation, settings, and dialogs

The menu's fullscreen and reduced-motion settings are functional. The Exit
button asks the browser to close the tab; browsers generally only permit a page
to close tabs that it opened, so a manual-close hint is provided as a fallback.
