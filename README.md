# EoGIS Conquest

A turn-based fantasy strategy game in a single HTML file. Raise an army, move your heroes across Europe and take seven great cities before your rivals do.

![Home page of EoGIS Conquest](docs/home.jpg)

## Play

**[Play it online](https://justeau.github.io/eogis-conquest/)**, or keep it on your computer or phone:

1. **[Download EoGIS-Conquest.html](https://github.com/justeau/eogis-conquest/releases/latest/download/EoGIS-Conquest.html)** (about 9 MB, latest version).
2. Open it in a browser.

**On a phone:** open the online version in Chrome, then choose *Add to Home screen* and *Install* in the menu. It then opens like an app, without the browser bar, and updates itself. It also works offline.

There is nothing you have to install, no account, no advertising and no tracking. The downloaded file works offline, and your game is saved in your browser. In English and French: the language is the first choice in Settings.

## What is in it

- **War of the Seven Cities:** a campaign for one player against two computer powers, over 39 territories, with recruits, heroes who gain skills, treasures and guardians.
- **Single battle:** one fight, with the army of your choice.
- **Training:** five short lessons, one idea at a time.
- **Three armies that play differently:** the knights of Aubelys, the Legions of the Abyss and the elves of Sylvanmoon.
- **Clear fights:** the likely losses on both sides are shown before you confirm an attack, and the Advice button suggests a move and explains it.
- **Your pace:** step by step, or up to four times as fast. Light and dark themes.

![A battle between the Kingdom and the Legions of the Abyss](docs/battle.jpg)

![The campaign map](docs/campaign.jpg)

## Change it

The source is in `src/`, the prepared pictures and sounds in `art/`. With Node.js installed, rebuild the single file with:

```bash
node build.mjs
```

- **Texts:** the source is in French; `src/en.mjs` holds the English. The build lists any text without a translation.
- **Balance:** `node tools/simulate.mjs` plays the armies against each other and prints the results.
- **Pictures:** put new originals in `art/source/`, named like the files in `art/`. Preparing them needs Python 3 and Pillow.

## Licences

The code is under the [MIT licence](LICENSE). **That licence does not cover the sound effects taken from Battle for Wesnoth**, which are under the GNU GPL, version 2 or later, nor the font. The built HTML file contains both. See [CREDITS.md](CREDITS.md) for authors, sources and terms.

## See also

[EoGIS Monitor](https://github.com/justeau/eogis-monitor), a world monitor, and [EoGIS France](https://github.com/justeau/eogis-monitor-france), France and its communes. Both are single HTML files too.
