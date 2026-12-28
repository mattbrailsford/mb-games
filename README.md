# MB Games

A growing arcade of original, browser-based games. No build step or external game engine required.

- [Play the arcade](https://mattbrailsford.github.io/mb-games/)
- Acorn Assault — a woodland slingshot physics puzzle with 72 levels and a daily challenge.
- Liquid Lab — a colourful test-tube sorting puzzle.
- White Christmas Wager — a festive single-round snow-catching arcade game.

## GitHub Pages

The website is contained in `docs/`. In repository **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/docs**, then save. GitHub Pages publishes automatically whenever changes are pushed to that source.

## Adding games

1. Add a folder under `docs/games/`, using a lowercase, hyphenated slug.
2. Put the game's `index.html`, scripts, styles and assets inside that folder.
3. Include an image named `cover.png` (ideally 640 × 360 pixels).
4. Append a game entry to `docs/games.json` with its `title`, `genre`, `description`, `path` and `cover` (both paths relative to `docs/`).
5. Add a link to `../../` from the game so players can return to the arcade.

Keep URLs relative so games work under the GitHub Pages project path. Each game is independent, so additional games can use their own technology.

## Local development

From the repository root, run `python3 -m http.server 8000 --directory docs`, then visit http://localhost:8000. Serving via HTTP (rather than opening the HTML file directly) allows the game catalogue JSON to load.

## Structure

```
docs/
  index.html
  games.json
  assets/
  games/
    acorn-assault/
      index.html
      game.js
      cover.png
```
