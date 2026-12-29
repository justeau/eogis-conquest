# How the game is made

For anyone who wants to understand or change the code. You need [Node.js](https://nodejs.org) 22 or later, nothing else: no package to install.

```bash
npm run build     # makes EoGIS-Conquest.html from src/ and art/
npm test          # checks the rules, the translation and the built page
```

Never edit `EoGIS-Conquest.html` by hand: the build overwrites it. To try a change, build, then open the file in a browser.

## The parts

| Folder | What it holds |
| --- | --- |
| `src/rules/` | The rules, without any display. They also run alone, in the tests and the tools. |
| `src/ui/` | What the player sees, hears and touches. |
| `src/en.mjs` | The English texts. |
| `src/modules.mjs` | The list of files, in order. |
| `art/` | Pictures and sounds, ready for the game. |
| `tools/` | Used by the build, or to check the balance of the game. |
| `test/` | The tests. |

**One script.** The build joins the files of `src/modules.mjs` into a single script. Files in `ui/` therefore use each other's names without importing them, and two files cannot declare the same name. A new file must be added to the list.

### The rules

| File | Contents |
| --- | --- |
| `armies.js` | Units, spells, traits, advice. **Most balance changes happen here.** |
| `engine.js` | A battle: movement, dice, morale, order of play. Starts with a description of all the data. |
| `ai.js` | The computer player, also behind the Advice button. |
| `lessons.js` | The five training battles. |
| `world.js` | The campaign: territories, gold, heroes, rivals. Starts with a description of all the data. |
| `map.js` | The shapes of the territories. Written by `tools/makemap.mjs`, not by hand. |

### The screens

| Files | Contents |
| --- | --- |
| `shared.js` | State of the battle screen, geometry of the board, small helpers. |
| `board.js`, `panels.js` | The board with its tokens; the panels and buttons around it. |
| `forecast.js` | What a tap would do, and the likely losses. |
| `playback.js`, `staging.js` | Playing back what happened; blows, spells, dust. |
| `controls.js` | Mouse, finger and keyboard. |
| `home.js`, `battle.js`, `settings.js`, `guide.js` | Home page, start and end of a battle, settings, guide. |
| `campaign*.js` | The campaign: state, map, panel, pointer, dialogs, orders, opening. |
| `icons.js`, `figures.js`, `scene.js`, `atlas.js`, `art.js` | Symbols, drawings, grounds, painted map, pictures. |
| `audio.js`, `fx.js` | Sounds and particles. |

## What happens during an attack

1. A tap on an enemy: `controls.js` finds the hex and `orderAt()` turns it into an order, such as `{ t: 'attack', from, target }`.
2. `forecast()` shows the likely losses, computed by the same `profile()` that the real attack uses.
3. Once confirmed, `act()` in `engine.js` applies the whole action **at once** and returns a list of events: move, strike, die, morale...
4. `playEvents()` shows them one by one. During that time the rules are already ahead of the picture, which is why some functions ask what the token shows and not what the unit is.
5. `nextTurn()` gives the hand to the player or to the computer.

In the campaign, `setBattle()` turns an attack into a battle and `settle()` brings the result back to the map.

## Recipes

After each one: `npm run build`, then `npm test`. The tests say what is missing.

**Change the strength of a unit.** Edit its line in `rules/armies.js`; the letters are explained at the top of the file. Then run `npm run simulate`, which plays the armies against each other and prints who wins. The test of the recorded games will fail, since the results have changed: if that is what you wanted, run `npm run record`.

**Fix or change a text.** The source is in French. Change it in its file, then change the same French text in `src/en.mjs`, with its English. To fix only the English, `src/en.mjs` is enough.

**Add a unit to the free lands.**

1. `rules/armies.js`: the unit in `FACTIONS.neutre`, and a line in `ADVICE`.
2. `rules/world.js`: its key in `locals()`, which chooses the guards of each territory.
3. `ui/icons.js`: its symbol.
4. A picture (see below), or a drawing in `ui/figures.js`.
5. `ui/staging.js`: the sound of its weapon in `WEAPON`, and its cry in `VOICE` if it has one.
6. `src/en.mjs`: its name and advice in English.

The three great armies must keep five units each, in the same order: saved campaigns rely on it. Replace a unit rather than adding one.

**Add a spell.** Describe it in `SPELLS` and give its key to an army, both in `rules/armies.js`. Then add its effect to `SHOW_SPELL` in `ui/staging.js`, and its English texts. The rules already know how to do dice, healing, and changes to hitting, saves, dice and movement.

**Add a lesson.** Add it to `LESSONS` in `rules/lessons.js`, and one line to `LESSON_SUMMARY` in `ui/home.js`. A hint is a condition and a text, shown once. Some texts say "five lessons" in words: search for "cinq".

**Change a picture or a sound.** Put a file with the same name in `art/`. A new name must first be listed in `tools/orders.mjs`. Pictures can also start from large originals: put them in `art/source/`, and the build removes the background and resizes them, with Python 3 and Pillow. Add the author and the licence to `CREDITS.md`.

## Things to know

- **Saved games.** A campaign is saved as it is in the browser. Renaming one of its fields breaks the games in progress.
- **Chance.** Rules never call `Math.random()`: they use the generator of the battle or of the campaign, so that a game can be replayed from its seed.
- **Two languages, one source.** The build makes the French game, swaps the texts to make the English one, and puts both in the page.
- **Online version.** `index.html` leads to the game, `manifest.webmanifest`, `icons/` and `sw.js` let a phone install it. A new version shows the second time the game is opened.
- **Formatting.** The code follows [Prettier](https://prettier.io), with the settings of `.prettierrc.json`: `npx prettier --write src tools test`.

## Publish a new version

1. Build and test, then raise the version in `package.json`.
2. Commit and push to `main`: the online version follows within a few minutes.
3. Create a release on GitHub and attach `EoGIS-Conquest.html`, so that the download link of the README gives the new file.
