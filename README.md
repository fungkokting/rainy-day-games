# Rainy Day Games

Sixteen browser games in one web app, ten of them in 3D. Pick one from the home screen, and use the grid button in any game's menu to come back.

| Game | What it is | Ages |
|---|---|---|
| Brinehollow (3D) | A dungeon crawl for loot: nine random floors, three heroes, three bosses and a town | 14 and up |
| Strait Lines (3D) | A transport tycoon: join up tropical islands with buses, lorries, trains and ferries | Any |
| Tall Kampong (3D) | Stack a block of flats and look after the residents, each with needs, moods and jobs | Any |
| Queue Number (3D) | Run a neighbourhood clinic: build rooms, hire staff, cure silly complaints | Any |
| Kopi Putt (3D) | Mini golf on a coffee shop table: 12 holes, 1 to 4 players on one phone | Any |
| Hornbill (3D) | Fly through rings between limestone islands before time runs out | Any |
| Lapis (3D) | Stack layers of kueh; whatever hangs over is cut off | Any |
| Satay Four (3D) | Four in a row on sixteen skewers, against the computer or a friend | Any |
| Paper Boat (3D) | Steer a paper boat down a monsoon canal to the sea before the rain soaks it | Any |
| Postmark (3D) | Roll a block through ink and stamp the letters: 36 boards and a daily one | Any |
| Durian Drop | Drop and merge fruit, from longan to durian, and fill orders | Any |
| Tin Roof | A rhythm game on falling raindrops: four songs, three levels each | Any |
| Otter Kitchen | A hawker stall maths game: orders, bills, change, fractions, clocks | Around 9 |
| Last Light | One-thumb rooftop swinging, with upgrades and a daily run | 14 and up |
| Edgework | Turn-based tactics on ice: skate a ring and whatever is inside sinks | 14 and up |
| Dry Tide | Real-time strategy, alone or online with up to four players | |

Progress is saved in the browser, on that device only. The home screen shows it under each game.

## Also here

`china-history/` is not a game: it is River of dynasties, an illustrated, interactive history of China. Open `china-history/index.html`. The words are in `data.js`, the picture credits in `credits.js`, and the pictures, from Wikimedia Commons, in `img/`.

## Hosting it

Turn on GitHub Pages: Settings > Pages > Deploy from a branch > `main`, `/ (root)`. There is nothing to build.

Over https it can be added to a phone's home screen, and it works offline after the first visit. Online battles in Dry Tide need a connection.

To try it on a computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

## How it fits together

| Path | What it holds |
|---|---|
| `index.html` | The home screen. Opens a game in a full-screen frame and gives it an address such as `#edgework` |
| `home.js` | The "All games" button added to each game's menu |
| `kit.js` | Saving, sound and random numbers, shared by Paper Boat, Postmark, Durian Drop, Tin Roof, Kopi Putt, Hornbill, Lapis and Satay Four |
| `kit3d.js`, `kit3d.css` | The view, model building, panels and page style shared by Kopi Putt, Hornbill, Lapis and Satay Four |
| `simkit.js`, `simkit.css` | The view, touch controls, panels, sound, saving and page style shared by Strait Lines, Tall Kampong and Queue Number |
| `lib/three.min.js` | The three.js 3D library, version 0.188.0, cut down to the parts used (MIT) |
| `lib/three-r128.min.js` | The full three.js release 128, used by Brinehollow, Strait Lines, Tall Kampong and Queue Number (MIT) |
| `games/<name>/` | One folder per game. Each also works when opened directly |
| `art/` | Poster pictures, taken from the games |
| `sw.js`, `manifest.webmanifest` | Offline use and installing |

To add a game: put it in `games/<name>/`, load `home.js` in its menu, then add a poster and a line in `GAMES` and `STATUS` in `index.html`, and list its files in `sw.js`.

In the eight games that share `kit.js` the rules are kept apart from the drawing, so they can be checked without a browser: `node games/paper-boat/bot.js` steers 240 canals and `node games/durian-drop/bot.js` plays 60 crates. Kopi Putt, Hornbill, Lapis and Satay Four each have a `bot.js` too, which checks the holes can be finished, the flights are fair and the difficulty is sensible. `node games/postmark/make-levels.js` makes new puzzle boards and solves each one.

Edgework has rules tests: `node --test games/edgework/test/rules.test.js`.

Dry Tide uses PeerJS (MIT, licence in its folder).
