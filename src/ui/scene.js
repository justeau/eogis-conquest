// The battlefield itself: ground, trees, rocks and hills, in the colours of the country where the battle takes place.
const THEMES = {
  meadow: {
    a: '#a9bd6a',
    b: '#6f8c43',
    dirt: '#b9a765',
    leaf: ['#4f7f35', '#6b9a3f', '#3f6b30'],
    rock: ['#a7a294', '#7d786c'],
    tuft: '#5f7f35',
    flower: ['#f4e36b', '#f3f0e6', '#e58fa8'],
    sky: 'pollen',
  },
  rain: {
    a: '#8fa866',
    b: '#567246',
    dirt: '#8e8a5c',
    leaf: ['#3d6b3b', '#55803f', '#2f5733'],
    rock: ['#98a09c', '#6b7471'],
    tuft: '#4d6b35',
    flower: ['#c9b4e0', '#eef0e8'],
    sky: 'rain',
  },
  snow: {
    a: '#eef3f5',
    b: '#b5c6d0',
    dirt: '#d5dfe4',
    leaf: ['#3f6a5a', '#54806c', '#2f5549'],
    rock: ['#a9b6be', '#77868f'],
    tuft: '#93a7ad',
    flower: ['#ffffff'],
    sky: 'snow',
    cap: 1,
  },
  forest: {
    a: '#9db06a',
    b: '#4f6d3f',
    dirt: '#8d8250',
    leaf: ['#6f9438', '#c08a2f', '#4d7a34'],
    rock: ['#8f9684', '#666d5c'],
    tuft: '#4f7030',
    flower: ['#e6d9a0', '#cdb98a'],
    sky: 'leaves',
  },
  ash: {
    a: '#a39c8c',
    b: '#57534c',
    dirt: '#6f685c',
    leaf: ['#4d4740', '#5a5249', '#3c3732'],
    rock: ['#77736e', '#4a4745'],
    tuft: '#4f4a40',
    flower: ['#c9c2b0'],
    sky: 'ash',
    dead: 1,
  },
  desert: {
    a: '#e3c98c',
    b: '#b98f56',
    dirt: '#cfae6c',
    leaf: ['#7c8b3c', '#95a04b', '#66752f'],
    rock: ['#c79c6c', '#94704a'],
    tuft: '#a58a4a',
    flower: ['#efe4c0', '#f6efd8'],
    sky: 'dust',
  },
};
// The country of each group of territories.
const THEME_OF = {
  nord: 'snow',
  iles: 'rain',
  gaules: 'meadow',
  germanies: 'forest',
  marches: 'forest',
  hispanies: 'desert',
  italies: 'desert',
  orient: 'desert',
  balkans: 'ash',
  levant: 'snow',
};
// Painted backgrounds and scenery, by the name of their file in art/.
const FOND = {
    meadow: 'prairie',
    rain: 'pluie',
    snow: 'neige',
    forest: 'foret',
    ash: 'cendres',
    desert: 'desert',
  },
  DECOR = { wood: 'decor-bois', rock: 'decor-rocher', hill: 'decor-colline' };
// Draws the ground as one SVG picture. The same battle always gets the same ground, hence the small random generator.
function ground(S, name, X, Y, hexPath, VW, VH) {
  const T = THEMES[name],
    n = S.terr.length;
  let seed = S.units.length * 7919 + S.terr.join('').length;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    pick = a => a[Math.floor(r() * a.length)],
    f = v => v.toFixed(1);
  const blob = (x, y, w, h, c, o) =>
    `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w)}" ry="${f(h)}" fill="${c}" fill-opacity="${o}"/>`;
  const w = VW.toFixed(0),
    h = VH.toFixed(0);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <style>
      .ink{stroke:#241a14;stroke-width:1.2;stroke-linejoin:round}
      .hex{fill:#fff;fill-opacity:.05;stroke:#1d1a10;stroke-opacity:.24;stroke-width:1}
    </style>
    <defs>
      <radialGradient id="gr" cx=".5" cy=".45" r=".75">
        <stop offset="0" stop-color="${T.a}"/>
        <stop offset="1" stop-color="${T.b}"/>
      </radialGradient>
      <filter id="grain" x="0" y="0" width="1" height="1">
        <feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="4" seed="3"/>
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 -.62"/>
      </filter>
      <radialGradient id="vig" cx=".5" cy=".5" r=".72">
        <stop offset=".62" stop-opacity="0"/>
        <stop offset="1" stop-opacity=".42"/>
      </radialGradient>
      <clipPath id="edge"><rect width="${VW}" height="${VH}" rx="12"/></clipPath>
    </defs>
    <g clip-path="url(#edge)">`;
  const painted = ART['fond-' + FOND[name]];
  if (!painted) {
    s += `<rect width="${VW}" height="${VH}" fill="url(#gr)"/>`;
    for (let i = 0; i < 16; i++)
      s += blob(
        r() * VW,
        r() * VH,
        40 + r() * 90,
        18 + r() * 40,
        pick([T.dirt, T.a, T.b]),
        0.16 + r() * 0.14,
      );
    s += `<rect width="${VW}" height="${VH}" filter="url(#grain)" opacity=".34"/>`;
  }
  for (let i = 0; i < n; i++) if (S.terr[i] !== 'void') s += `<path class="hex" d="${hexPath(i, 39)}"/>`;
  // The drawings below stand in for the painted pictures of art/ when these are missing.
  const conifer = (x, y, k) => {
    const c = pick(T.leaf),
      snow = '<path d="M0-36L5-26L1-28L-4-26zM-7-14L-3-19L2-16L7-19L9-12L3-14z" fill="#fff"/>';
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k * 1.25)})">
      <ellipse cx="3" cy="1" rx="9" ry="3.500" fill="#000" fill-opacity=".22"/>
      <path d="M-1.500 0V-7H1.500V0z" fill="#5b3f26"/>
      <path d="M0-36L9-19H5L11-6H-11L-5-19H-9z" fill="${c}" class="ink"/>
      <path d="M0-36L9-19H5L11-6H3L1-19z" fill="#000" fill-opacity=".16"/>
      ${T.cap ? snow : ''}
    </g>`;
  };
  const oak = (x, y, k) => {
    const c = pick(T.leaf),
      branches = `
        <path d="M0-10L-8-22M0-13L8-25M1-16L0-30M-5-18L-12-19M6-22L12-21"
          fill="none" stroke="#4a342c" stroke-width="2.400" stroke-linecap="round"/>`,
      leaves = `
        <path d="M-12-12C-18-20-11-29-5-28C-2-36 9-34 10-27C18-25 17-13 10-11C4-8-6-8-12-12z" fill="${c}" class="ink"/>
        <path d="M-8-18C-9-24-3-27 1-25C3-28 8-26 8-22C3-23-4-22-8-18z" fill="#fff" fill-opacity=".22"/>`;
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k * 1.2)})">
      <ellipse cx="4" cy="1" rx="12" ry="4" fill="#000" fill-opacity=".22"/>
      <path d="M-2.500 1L-1-12H2L3 1z" fill="#6a4a2b" class="ink"/>
      ${T.dead ? branches : leaves}
    </g>`;
  };
  const hill = (x, y) => `<g transform="translate(${f(x)} ${f(y)})">
      <ellipse cx="4" cy="16" rx="35" ry="12" fill="#000" fill-opacity=".16"/>
      <path d="M-34 15C-26-16-8-22 4-19C20-16 29-2 34 15Q0 27-34 15z" fill="${T.a}" class="ink"/>
      <path d="M4-19C20-16 29-2 34 15Q18 21 6 21Q16-2 4-19z" fill="${T.b}" fill-opacity=".75"/>
    </g>`;
  const rock = (x, y) => `<g transform="translate(${f(x)} ${f(y)})">
      <ellipse cx="5" cy="19" rx="35" ry="11" fill="#000" fill-opacity=".25"/>
      <path d="M-32 19L-22-8L-9-32L2-12L12-24L26-1L33 19z" fill="${T.rock[0]}" class="ink"/>
      <path d="M-9-32L2-12L12-24L26-1L33 19H8L13 1L2 19H-6L-1-5z" fill="${T.rock[1]}"/>
      ${T.cap ? '<path d="M-9-32L-1-17L-8-20L-15-19z" fill="#fff"/>' : ''}
    </g>`;
  const grass = (x, y) =>
    `<path d="M${f(x - 4)} ${f(y)}l-2-6M${f(x)} ${f(y)}v-8M${f(x + 4)} ${f(y)}l2-6"
      fill="none" stroke="${T.tuft}" stroke-width="1.600" stroke-linecap="round"/>`;
  const flowers = (x, y) =>
    `<circle cx="${f(x)}" cy="${f(y)}" r="2" fill="${pick(T.flower)}"/>
    <circle cx="${f(x + 5)}" cy="${f(y + 3)}" r="1.600" fill="${pick(T.flower)}"/>`;
  const pebble = (x, y) =>
    `<ellipse cx="${f(x)}" cy="${f(y)}" rx="4.500" ry="3" fill="${T.rock[0]}" class="ink"/>`;
  const tree = (x, y, k) => ((T.cap || r() < 0.3) && !T.dead ? conifer(x, y, k) : oak(x, y, k));
  const cells = [...S.terr.keys()].filter(i => S.terr[i] !== 'void').sort((a, b) => Y(a) - Y(b));
  for (const i of cells) {
    const x = X(i),
      y = Y(i),
      k = S.terr[i];
    if (ART[DECOR[k]]) continue;
    if (k === 'hill') s += hill(x, y);
    else if (k === 'rock') s += rock(x, y);
    else if (k === 'wood')
      s +=
        `<ellipse cx="${f(x)}" cy="${f(y + 6)}" rx="35" ry="26" fill="${T.leaf[2]}" fill-opacity=".34"/>` +
        tree(x - 17, y - 4, 0.85) +
        tree(x + 17, y - 5, 0.8) +
        tree(x - 24, y + 14, 0.75) +
        tree(x + 24, y + 13, 0.8);
    else if (!painted)
      for (let j = 0; j < 2; j++) {
        const a = x + (r() - 0.5) * 52,
          b = y + (r() - 0.5) * 44,
          q = r();
        if (q < 0.5) s += grass(a, b);
        else if (q < 0.68) s += flowers(a, b);
        else if (q < 0.78) s += pebble(a, b);
      }
  }
  return s + `<rect width="${VW}" height="${VH}" fill="url(#vig)"/></g></svg>`;
}
// What the heroes shout before a battle.
const CRIES = {
  royaume: [
    'Pour Aubelys, serrez les rangs !',
    'Que nos bannières ne tombent pas !',
    'Chevaliers, abaissez vos lances !',
  ],
  chaos: ['Le Gouffre a faim.', 'Pas de quartier, pas d’aube !', 'Brûlez tout ce qui tient debout !'],
  elfes: ['La forêt se souvient.', 'Vite, avant que la lune ne tombe.', 'Une flèche, une promesse.'],
  neutre: ['Vous ne passerez pas !', 'Cette terre est à nous.', 'Aux remparts !'],
};
