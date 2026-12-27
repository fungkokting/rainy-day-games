# Rainy Day Games

Four browser games in one web app. Pick one from the home screen, and use the grid button in any game's menu to come back.

| Game | What it is | Ages |
|---|---|---|
| Otter Kitchen | A hawker stall maths game: orders, bills, change, fractions, clocks | Around 9 |
| Last Light | One-thumb rooftop swinging, with upgrades and a daily run | 14 and up |
| Edgework | Turn-based tactics on ice: skate a ring and whatever is inside sinks | 14 and up |
| Dry Tide | Real-time strategy, alone or online with up to four players | |

Progress is saved in the browser, on that device only. The home screen shows it under each game.

## Hosting it

Turn on GitHub Pages: Settings > Pages > Deploy from a branch > `main`, `/ (root)`. There is nothing to build.

Over https it can be added to a phone's home screen, and it works offline after the first visit. Online battles in Dry Tide need a connection.

To try it on a computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

## How it fits together

| Path | What it holds |
|---|---|
| `index.html` | The home screen. Opens a game in a full-screen frame and gives it an address such as `#edgework` |
| `home.js` | The "All games" button added to each game's menu |
| `games/<name>/` | One folder per game. Each also works when opened directly |
| `art/` | Poster pictures, taken from the games |
| `sw.js`, `manifest.webmanifest` | Offline use and installing |

To add a game: put it in `games/<name>/`, load `home.js` in its menu, then add a poster and a line in `GAMES` and `STATUS` in `index.html`, and list its files in `sw.js`.

Edgework has rules tests: `node --test games/edgework/test/rules.test.js`.

Dry Tide uses PeerJS (MIT, licence in its folder).
