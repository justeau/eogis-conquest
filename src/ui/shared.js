// Small tools and the state of the battle screen, used by all the files below.
// store keeps settings and saved games in the browser; it stays silent when the browser forbids it.
const $ = id => document.getElementById(id),
  store = {
    get(k) {
      try {
        return localStorage.getItem('eogis-conquest.' + k);
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('eogis-conquest.' + k, v);
      } catch {
        /* private mode */
      }
    },
  };
// On an upright phone the board is turned a quarter, your side at the bottom, so that the hexes are larger.
const smallScreen = matchMedia('(max-width:900px)'),
  uprightPhone = matchMedia('(max-width:900px) and (orientation:portrait)');
// Geometry of the board, in the units of the drawing. Hexes are numbered row by row, see rules/engine.js.
const HEX = 40,
  HEX_WIDTH = HEX * Math.sqrt(3),
  PAD = 24,
  boardLength = () => 2 * PAD + HEX_WIDTH * (battle.w + 0.5),
  boardWidth = () => 2 * PAD + HEX * (1.5 * battle.h + 0.5);
const landscapeX = i => PAD + HEX_WIDTH / 2 + col(i) * HEX_WIDTH + (row(i) & 1 ? HEX_WIDTH / 2 : 0),
  landscapeY = i => PAD + HEX + row(i) * HEX * 1.5;
const hexX = i => (uprightPhone.matches ? landscapeY(i) : landscapeX(i)),
  hexY = i => (uprightPhone.matches ? boardLength() - landscapeX(i) : landscapeY(i));
const hexPath = (i, r = HEX) => {
  let s = '';
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI / 180) * (60 * k - (uprightPhone.matches ? 0 : 90));
    s +=
      (k ? 'L' : 'M') + (hexX(i) + r * Math.cos(a)).toFixed(1) + ' ' + (hexY(i) + r * Math.sin(a)).toFixed(1);
  }
  return s + 'Z';
};
const icon = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true">${ICONS[k]}</svg>`;
const blason = f =>
  ART['blason-' + f]
    ? `<img class="blason" src="${ART['blason-' + f].src}" alt="">`
    : `<div class="crest" style="${colors(f)}">${icon(CREST[f])}</div>`;
if (ART['titre-barre'])
  document.querySelector('header h1').innerHTML =
    `<img class="logo" src="${ART['titre-barre'].src}" alt="EoGIS Conquest">`;
const mini = (k, f) =>
  `<svg class="mini" viewBox="-32 -56 64 64" aria-hidden="true">
    <ellipse cy="2" rx="27" ry="5" fill="#000" fill-opacity=".25"/>${ART[k] ? stand(ART[k], 54) : troop(k, f, GIANTS.includes(k) ? 1 : 2)}</svg>`;
// French adds an s. The English version of this line, in src/en.mjs, also uses the exceptions below.
const PLURALS = {
  die: 'dice',
  loss: 'losses',
  victory: 'victories',
  territory: 'territories',
  'great city': 'great cities',
};
const plural = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`,
  roughly = x => (x < 0.95 ? 'moins d’1' : 'environ ' + Math.round(x));
// State of the battle screen. The rules only know `battle`; everything else is about what is shown.
let battle, // the battle being played, see rules/engine.js
  mySide = 0, // the player always has side 0, on the left
  phase = 'idle', // idle, deploy, play or end
  busy = false, // events are being played back
  auto = false, // the computer plays for the player
  pace = store.get('pace') || 'step',
  currentLesson = null, // set during a training lesson
  campaignBattle = null, // set when the battle belongs to a campaign
  hintsShown = null,
  coachText = '',
  waiting = null, // in step mode, what the next tap must resume
  magicOpen = false,
  mustConfirm = false, // an order is shown and waits for a second tap
  battleId = 0, // grows with each battle: old playbacks notice it and stop
  spell = null, // the spell being aimed
  hover = null,
  pickedUnit = null,
  pendingOrder = null,
  reachable = null, // where the current unit can go, see reachableHexes()
  dice = ''; // the last roll, as HTML
const speed = () => +pace || 1;
const colors = f => `--c:${FACTIONS[f].color};--k:${FACTIONS[f].dark}`,
  factionOf = unit => battle.heroes[unit.side].f,
  unitById = id => battle.units.find(unit => unit.id === id);
const heroName = s => battle.heroes[s].name || FACTIONS[battle.heroes[s].f].hero;
// Large units roll many dice: past thirty, equal dice are counted instead of drawn one by one.
const diceRow = (a, f) =>
  a.length <= 30
    ? a.map(v => die(v, f(v))).join('')
    : [...new Set(a)].map(v => `${die(v, f(v))}<b class="x">×${a.filter(x => x === v).length}</b>`).join('');
// Waits, shorter when the player chose a faster pace.
const sleep = ms => new Promise(r => setTimeout(r, ms / speed()));
