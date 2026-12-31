# Crossword League

A browser game about Runeterra lore. Each of eight interconnected clues points toward a mystery champion or their world. Every correct word reveals another 12.5% of the picture, starting on all four edges and moving inward. The center stays covered until the eighth word or the end of the round.

## Play

Open index.html in a browser. For a local HTTP server, run `npm start` with Python 3 installed and open [localhost:8080](http://localhost:8080). No install, account or API key is needed.

- Choose a square and type. Tap a crossing twice to change direction. Arrow keys move between squares and Enter cycles clues. Skip letters already locked in teal.
- A red entry needs a correction. Use up to three letter hints per round.
- Pick a champion and skin whenever you are ready. You have five guesses. A correct champion locks in even if the skin is wrong. Repeating a guess costs nothing.
- Progress and streaks are saved in local storage where available. There are eight themed crosswords with 64 entries and 19 champion and skin combinations. The deck cycles through every crossword before repeating.

## Data and artwork

The roster uses [syllable-league's data.json](https://github.com/flogert/syllable-league/blob/main/data.json). The game checks that source and [Riot Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon) for champion and skin metadata. The included snapshot covers 173 champions and 1,976 non-default skin names and numbers from patch 16.24.1. Only champions with hand-written grids in puzzles.js are mystery answers. No keys or server-side processing are required.

The included illustrations are original fantasy scenery. The lore clues identify the champion, and the scenery suggests the skin line. The game does not download Riot splash images. To use your own pictures, select **Use your own artwork** and choose images named after full skin names, such as `High Noon Lucian.jpg` or `PROJECT Vayne.webp`. Use images you have permission to use. Files can also use a champion ID and a Data Dragon skin number, such as `Lucian_8.jpg`. Matching ignores spaces and punctuation. Both views preserve the full picture. Pictures are temporary browser object URLs. They are never uploaded or persisted.

## Development

Each new or restored round has a champion ID in `game.champ`, a full skin name in `game.skinName`, and the numeric Data Dragon `num` field in `game.skinNum`. The separate `game.art` value selects a scene in the local atlas. The bundled catalog supplies the number immediately, including for older saves. The picker refreshes metadata when a champion is selected.

- Run `npm test` with Node 20+ to verify crossings, answers, deck rotation, guesses and reveal order.
- Run `npm run bundle` to build a single offline-capable dist/Crossword-League.html.
- Add eight connected entries per champion to puzzles.js with zero-based coordinates. Map the champion to scene numbers and full skin names in engine.js and ensure each name has a matching record in catalog.js. The 3 by 3 atlas is indexed in reading order, with index 0 reserved for the page background.
- The game is client-side and intended for casual play. Answers can be inspected in source.

Crossword League is an unofficial fan project. League of Legends and its associated names belong to Riot Games. Riot Games does not sponsor or endorse this game.
