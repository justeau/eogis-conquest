// The miniatures. Feet at 0,0, facing right, about 40 units tall. Moving parts carry the classes arm, wing, leg, tail.
const PAL = {
  royaume: { a: '#2f5fb3', b: '#e3b34d', c: '#1c3466', m: '#cfd6de', d: '#2a2f3a', s: '#e9bd97' },
  chaos: { a: '#a32a24', b: '#c98a3a', c: '#4a1113', m: '#6b6670', d: '#241a1e', s: '#cf9a86' },
  elfes: { a: '#3c8a5c', b: '#e8d9a0', c: '#1d4a35', m: '#dfe9e2', d: '#26392c', s: '#f3d3b0' },
  neutre: { a: '#8a7a5c', b: '#c9b27c', c: '#4c4333', m: '#b9b4a8', d: '#302b22', s: '#e0b48e' },
};
const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`,
  line = (d, c, w) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" class="nl"/>`;
const HELM = {
  kettle: P => p('M-5-29Q1-39 8-29z', P.m) + p('M-8-29Q1-32 11-29Q1-26-8-29z', P.m),
  great: P =>
    p('M-5-34Q1-37 7-34V-23Q1-20-5-23z', P.m) +
    line('M1-29H7M3-32V-24', P.d, 1.3) +
    p('M-1-36Q0-43 6-42Q3-39 3-35z', P.a),
  plume: P =>
    p('M-5-27Q-6-36 1-36Q8-36 7-27L7-23H2L3-27z', P.m) + p('M0-35C-3-44-13-42-15-33C-10-38-6-36-4-32z', P.a),
  hood: P => p('M-6-22C-9-35 2-39 6-33C8-30 7-29 6-28L2-31L0-23z', P.c),
  horned: P =>
    p('M-5-27Q-6-36 1-36Q8-36 7-27V-22H-4z', P.m) +
    p('M-4-32C-12-32-13-39-10-44C-9-38-5-37-2-36z', '#e9dcc0') +
    p('M6-32C13-32 15-39 12-44C11-39 8-37 4-36z', '#e9dcc0') +
    line('M2-28H7', '#ff5a3c', 1.8),
  wild: P =>
    p('M-6-24C-11-31-6-38 0-36C6-39 10-33 7-30C3-32 0-31-1-27z', '#7a3517') +
    p('M1-23Q5-17 7-23z', '#7a3517'),
  flame: P =>
    p('M-5-27C-9-36-3-37-3-44C1-41 2-39 3-36C5-38 5-40 5-42C11-35 9-30 7-27z', '#ff9a2e', 'class="fire"') +
    p('M-3-28C-4-33 0-34 1-38C4-34 6-32 5-28z', '#ffe07a', 'class="fire"'),
  elven: P =>
    p('M-5-26Q-6-34 0-37L-2-46Q7-39 8-28L3-30z', P.m) +
    p('M-5-28C-11-23-10-16-8-13C-6-17-4-21-3-25z', '#f0dc9a'),
  bare: P =>
    p('M-5-26C-9-34 0-38 5-34C8-32 8-30 7-29C3-32 0-31-1-27C-3-20-8-16-11-15C-8-20-7-23-5-26z', '#f3e6b4'),
  crown: P =>
    p('M-5-27Q-6-35 1-35Q8-35 7-27L7-23H2L3-27z', P.m) +
    p('M-6-33L-6-41L-2-37L1-43L4-37L8-41L8-33z', '#f1c23f'),
};
const ARMS = {
  pike: P =>
    line('M7 1L15-52', '#7a5630', 2) +
    p('M15-61L18.500-51L12.500-50z', P.m) +
    p('M14.500-49L6-45L13.500-41z', P.a, 'class="flag"'),
  sword: P => p('M9-17L22-37L25-39L24-35L12-15z', P.m) + line('M7-19L14-13', P.b, 2.4),
  axe: P =>
    line('M5-10L19-39', '#6b4524', 2.4) +
    p('M16-41C22-46 30-42 31-34C26-35 23-32 21-27C19-31 16-34 13-35z', P.m),
  mace: P =>
    line('M7-14L20-36', '#6b4524', 2.6) +
    p('M17-44L22-41L27-43L26-37L29-33L23-32L20-28L17-33L12-34L16-38z', P.m),
  crossbow: P =>
    line('M2-17L22-20', '#7a5630', 3.2) +
    line('M15-28Q23-20 17-11', P.m, 2.4) +
    line('M15-28L9-18L17-11', '#efe6cd', 0.9),
  bow: P =>
    line('M12-36Q24-20 13-3', '#8a5b2c', 2.4) +
    line('M12-36L8-19L13-3', '#efe6cd', 0.9) +
    line('M7-19L25-20', '#efe6cd', 1.2) +
    p('M25-22.500L30-20L25-17.500z', P.m),
  staff: P =>
    line('M8 0L13-38', '#5a3a22', 2.4) +
    p('M13-54C19-48 20-44 18-40C16-36 9-36 8-41C7-45 12-47 13-54z', '#ff8a2a', 'class="fire"') +
    p('M13-48C16-44 16-42 15-40C13-38 11-39 11-42C11-44 13-45 13-48z', '#ffe58a', 'class="fire"'),
  leaf: P => line('M7 1L14-38', '#8a6a3a', 2) + p('M15-57C20-50 19-42 14-37C10-43 11-51 15-57z', P.m),
  twin: P =>
    p('M8-17C18-22 26-30 27-41C31-28 24-17 11-13z', P.m) + p('M3-13C14-10 24-13 31-20C29-9 16-3 4-9z', P.m),
  lance: P =>
    line('M-12-8L40-30', '#e8dcc0', 2.8) +
    p('M40-32L49-34L42-27z', P.m) +
    p('M34-29L22-34L27-24z', P.a, 'class="flag"'),
  banner: P =>
    line('M6-6L6-58', '#7a5630', 2.2) +
    p('M6-58C-2-62-9-54-18-58L-16-40C-8-37-2-44 6-40z', P.a, 'class="flag"') +
    p('M-10-55L-3-55L-3-46L-6.500-43L-10-46z', P.b, 'class="flag"'),
};
const SHIELD = {
  kite: P => p('M-1-21Q6-23 13-21Q14-9 6-2Q-2-9-1-21z', P.a) + line('M6-20V-5M0-15H12', P.b, 2),
  round: P =>
    `<circle cx="5" cy="-13" r="7" fill="${P.c}"/><circle cx="5" cy="-13" r="2.200" fill="${P.m}"/>`,
  spiked: P => p('M-1-22L6-19L13-22L11-9L6-1L1-9z', P.c) + p('M6-16L9-11L6-6L3-11z', P.b),
  leaf: P => p('M6-24C14-18 14-8 6-1C-2-8-2-18 6-24z', P.a) + line('M6-21V-4', P.b, 1.5),
};
function man(P, o) {
  const top =
    (o.cape ? p('M-4-22C-13-17-14-8-12-2L-3-5z', o.cape, 'class="cape"') : '') +
    (o.legs === false
      ? ''
      : `<g class="leg l1">${p('M-5-9L-6 0H-1L0-8z', P.d)}</g><g class="leg l2">${p('M0-9L2 0H7L6-9z', P.d)}</g>`) +
    p('M-6-22Q0-25 6-22L7-8Q0-5-7-8z', o.body || P.a) +
    p('M-7-13H7V-10.500H-7z', P.b) +
    (o.plate ? p('M-6-22Q0-25 6-22L5-16Q0-13-6-16z', P.m) : '') +
    `<circle cx="1.500" cy="-27" r="5" fill="${P.s}"/>` +
    HELM[o.helm](P);
  return (
    top +
    (o.off || '') +
    `<g class="arm">${ARMS[o.arm](P)}${line('M-1-19L7-16', o.sleeve || P.c, 4)}</g>` +
    (o.shield ? SHIELD[o.shield](P) : '')
  );
}
const legs = (c, w = 3.4) =>
  `<g class="leg l1">${line('M-13-14L-15-7L-13 0M12-15L14-7L12 0', c, w)}</g><g class="leg l2">${line('M-9-13L-8-6L-10 0M8-15L7-7L9 0', c, w)}</g>`;
function horse(P, coat, cloth, stag) {
  return (
    p('M-16-22C-23-22-25-14-23-7C-21-12-19-15-15-17z', stag ? coat : '#2e221a', 'class="tail"') +
    legs(coat) +
    p(
      'M-17-19C-18-27-8-27 2-25C8-25 11-30 13-37L15-42L18-38C24-36 27-31 27-28L24-26L18-29C16-24 16-19 13-16C8-12-10-12-15-14z',
      coat,
    ) +
    (stag
      ? line('M15-39C13-46 9-47 8-54M12-47L16-53M17-40C19-46 24-47 26-54M20-46L19-52', '#efe0b8', 2)
      : p('M12-38C6-36 5-30 3-26L8-26C9-31 12-34 14-36z', '#2e221a')) +
    p('M-17-20C-17-27-6-27 5-25C5-18 5-13 3-8Q-7-4-17-9z', cloth) +
    line('M-17-10Q-7-5 3-9', P.b, 1.8) +
    `<circle cx="20" cy="-33" r="1.200" fill="#1a1a1a"/>`
  );
}
const rider = (P, mount, o) =>
  mount +
  `<g class="rider" transform="translate(-5 -17)">${man(P, { ...o, legs: false })}${p('M-3-9L3-1L7-2L4-10z', P.d)}</g>`;
const pinion = (c, e, bat) =>
  `<g class="wing">${bat ? p('M-3-34C-14-54-30-58-44-54C-38-48-38-43-39-37C-33-40-29-37-28-31C-22-35-18-32-16-26C-12-29-7-28-3-24z', c) + line('M-3-32C-16-46-28-52-44-54M-10-38L-28-31M-7-35L-16-26', e, 1.4) : p('M-2-26C-8-46-22-56-36-56C-34-51-34-48-36-44C-31-44-30-41-31-37C-26-37-24-35-24-31C-18-32-12-28-6-20z', c) + line('M-6-28C-14-42-22-48-32-52M-10-30L-29-39M-9-26L-22-32', e, 1.3)}</g>`;
const FIGURES = {
  piquiers: P => man(P, { helm: 'kettle', arm: 'pike' }),
  arbaletriers: P => man(P, { helm: 'hood', arm: 'crossbow', body: P.c }),
  gardes: P => man(P, { helm: 'great', arm: 'sword', shield: 'kite', plate: 1 }),
  chevaliers: P => rider(P, horse(P, '#8a6a4a', P.a), { helm: 'plume', arm: 'lance', plate: 1 }),
  griffons: P =>
    pinion('#d8b06a', '#7a5630') +
    p('M-16-14C-24-15-27-22-25-28C-22-22-19-20-14-19z', '#a87a3f', 'class="tail"') +
    legs('#a87a3f', 4) +
    p('M-17-15C-19-25-8-26 2-24C6-30 10-35 16-35C14-26 16-18 13-13C6-9-11-9-16-12z', '#c4954f') +
    p('M4-26C5-37 11-43 19-42C24-41 27-38 28-33L20-33C20-28 17-22 12-20C6-19 4-22 4-26z', '#f5ead0') +
    p('M22-38C28-39 32-35 31-29C28-32 25-32 21-32z', '#e9a52c') +
    '<circle cx="20" cy="-37" r="1.400" fill="#1a1a1a"/>',
  maraudeurs: P => man(P, { helm: 'wild', arm: 'axe', body: '#8b5a3c', sleeve: P.s, shield: 'round' }),
  cracheurs: P => man(P, { helm: 'flame', arm: 'staff', body: P.c, cape: '#7b1d14' }),
  molosses: P =>
    `<g transform="scale(1.050)">` +
    p('M-17-17C-25-19-28-26-26-30C-23-25-20-22-15-21z', '#3a2a2c', 'class="tail"') +
    legs('#3a2a2c', 4) +
    p(
      'M-18-14C-20-24-8-24 2-22C6-27 11-31 15-31L16-37L20-31C26-29 30-25 31-21L26-18L17-18C15-14 14-12 11-10C4-7-10-8-16-10z',
      '#5a3b3c',
    ) +
    p('M-12-22L-9-29L-6-23L-3-29L0-23L3-29L6-25L4-20H-10z', '#c23b26') +
    line('M20-19L22-16L24-19L26-16L28-19', '#fff', 1.2) +
    '<circle cx="21" cy="-26" r="1.700" fill="#ffcf3a"/></g>',
  maudits: P => man(P, { helm: 'horned', arm: 'mace', body: P.d, plate: 1, shield: 'spiked', cape: P.a }),
  demon: P =>
    pinion('#6d1518', '#2a0a0c', 1) +
    `<g transform="translate(2 0) scale(-.8 1)">${pinion('#551013', '#2a0a0c', 1)}</g>` +
    p('M-10-6C-20-6-24-14-20-20C-18-14-14-12-9-12z', '#8d2320', 'class="tail"') +
    `<g class="leg l1">${p('M-10-16L-13 0H-4L-2-14z', '#6d1518')}</g><g class="leg l2">${p('M2-16L4 0H13L10-16z', '#6d1518')}</g>` +
    p('M-12-38Q0-44 12-38L10-14Q0-9-10-14z', '#b0322a') +
    p('M-7-33Q0-29 7-33L5-20Q0-17-5-20z', '#d1573f') +
    '<circle cx="2" cy="-46" r="7.500" fill="#b0322a"/>' +
    p('M-4-50C-15-49-17-59-12-66C-11-58-6-56-1-54z', '#efe0c0') +
    p('M7-50C18-49 20-59 15-66C14-58 9-56 4-54z', '#efe0c0') +
    line('M1-47L4-46M9-47L6-46', '#ffe04a', 2) +
    line('M1-42H8', '#2a0a0c', 1.6) +
    `<g class="arm">${line('M12-8L27-50', '#3a2418', 3)}${p('M22-54C32-64 44-58 46-44C38-47 32-42 30-34C27-41 22-44 18-45z', '#8d8a94')}${line('M4-33L17-24', '#b0322a', 6.5)}</g>`,
  lanciers: P => man(P, { helm: 'elven', arm: 'leaf', shield: 'leaf' }),
  archers: P => man(P, { helm: 'bare', arm: 'bow', body: P.a, cape: P.c }),
  danselames: P => man(P, { helm: 'bare', arm: 'twin', body: '#e8efe6', sleeve: P.s, cape: '#7a4a9a' }),
  cerfs: P => rider(P, horse(P, '#b98a56', P.a, 1), { helm: 'elven', arm: 'lance', cape: P.c }),
  ancien: P =>
    `<g class="leg l1">${p('M-12-18L-18 0H-4L-2-14z', '#5c3f26')}</g><g class="leg l2">${p('M2-16L5 0H19L11-18z', '#5c3f26')}</g>` +
    p('M-12-46Q0-52 12-46C10-34 14-24 12-13Q0-7-12-13C-14-26-9-34-12-46z', '#7a5432') +
    line('M-5-40C-6-30-4-24-6-16M4-42C6-32 3-26 6-16', '#4a311c', 1.6) +
    `<g class="arm">${line('M9-38C22-38 24-28 30-22M24-30L33-32M28-24L27-15', '#6b4729', 5)}</g>` +
    line('M-10-38C-22-38-24-26-27-17M-24-26L-32-25', '#6b4729', 5) +
    p(
      'M-18-46C-28-52-22-64-12-62C-10-72 6-74 10-64C20-68 28-56 19-48C12-42-10-41-18-46z',
      '#4f9a4a',
      'class="crown"',
    ) +
    p('M-12-52C-14-60-4-64 0-58C4-64 14-60 12-52z', '#7cc06a', 'class="crown"') +
    '<circle cx="-3" cy="-38" r="2" fill="#d9ff7a"/><circle cx="6" cy="-38" r="2" fill="#d9ff7a"/>' +
    line('M-3-29Q2-32 7-29', '#2c1c0e', 2) +
    line('M-6-42L-1-40M9-42L4-40', '#2c1c0e', 1.6),
  miliciens: P => man(P, { helm: 'kettle', arm: 'leaf' }),
  chasseurs: P => man(P, { helm: 'bare', arm: 'bow', cape: P.c }),
  mercenaires: P => man(P, { helm: 'kettle', arm: 'leaf', body: P.m }),
  cavaliers: P => rider(P, horse(P, '#7a5432', P.c), { helm: 'bare', arm: 'lance' }),
  ours: P => FIGURES.molosses(P),
  troll: P => FIGURES.ancien(P),
  vouivre: P => FIGURES.demon(P),
  cyclope: P => FIGURES.demon(P),
};
const LORD = {
  royaume: P => rider(P, horse(P, '#f1ece0', P.a), { helm: 'crown', arm: 'banner', plate: 1, cape: P.b }),
  chaos: P => rider(P, horse(P, '#2d2529', P.c), { helm: 'horned', arm: 'banner', plate: 1, cape: P.a }),
  elfes: P => rider(P, horse(P, '#efe6d2', P.a, 1), { helm: 'bare', arm: 'banner', cape: '#cfe6d6' }),
  neutre: P => man(P, { helm: 'kettle', arm: 'banner', shield: 'round' }),
};
const lordFigure = f =>
  `<g class="fig">${ART['heros-' + f] ? stand(ART['heros-' + f], 60) : LORD[f](PAL[f])}</g>`;
const GIANTS = ['demon', 'ancien', 'troll', 'vouivre', 'cyclope'];
const BIG = {
  cavaliers: 2,
  ours: 2,
  troll: 1,
  vouivre: 1,
  cyclope: 1,
  chevaliers: 2,
  cerfs: 2,
  molosses: 3,
  griffons: 2,
  demon: 1,
  ancien: 1,
};
// Where each miniature stands on the base, back row first, and the size of the drawing.
const SPOTS = {
  1: [[0, 0]],
  2: [
    [-9, -8],
    [8, 3],
  ],
  3: [
    [0, -11],
    [-14, 1],
    [12, 3],
  ],
  5: [
    [-9, -13],
    [10, -12],
    [-19, 0],
    [0, 0],
    [18, 2],
  ],
};
const crew = (k, n0) => {
  const most = BIG[k] || 5;
  return most < 5
    ? Math.min(most, n0 >= 2 ? Math.max(2, Math.min(3, n0)) : 1)
    : n0 >= 9
      ? 5
      : n0 >= 3
        ? 3
        : Math.max(1, n0);
};
function troop(k, f, n0) {
  // A picture stands alone for its unit: at this size one large figure reads better than a crowd.
  if (ART[k])
    return `<g class="spot"><g class="fig" style="animation-delay:-${(k.length * 0.13).toFixed(2)}s">${stand(ART[k], GIANTS.includes(k) ? 90 : 74)}</g></g>`;
  const n = crew(k, n0),
    one = FIGURES[k](PAL[f]),
    s = GIANTS.includes(k) ? 1.15 : BIG[k] ? 0.9 : n >= 5 ? 0.8 : 0.95;
  return SPOTS[n]
    .map(
      ([x, y], i) =>
        `<g class="spot" transform="translate(${x} ${y}) scale(${s})"><g class="fig" style="animation-delay:-${(i * 0.37 + k.length * 0.13).toFixed(2)}s">${one}</g></g>`,
    )
    .join('');
}
