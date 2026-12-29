// Emblems, drawn on a 64 x 64 square. i = ivory, k = dark, g = gold (classes set in style.css).
const spear = (x, t = 8) =>
  `<path class="i" d="M${x - 1.6} ${t + 10}h3.2V58h-3.2z"/><path class="i" d="M${x} ${t - 4}l5 9-5 9-5-9z"/>`;
const flip = s => `<g transform="translate(64 0) scale(-1 1)">${s}</g>`,
  both = s => s + flip(s);
const wing =
  '<path class="i" d="M27 30C20 16 11 11 2 11c2 4 2 7 1 10 3 1 4 3 4 6 3 0 5 2 5 5 4-1 6 1 7 5 3-1 6 0 8 3z"/>';
const ICONS = {
  piquiers: spear(18, 12) + spear(32, 6) + spear(46, 12) + '<path class="g" d="M12 38h40v5H12z"/>',
  arbaletriers:
    '<path class="i" d="M29.5 14h5v44h-5z"/><path class="i" d="M4 30C10 14 22 10 32 10s22 4 28 20l-5 1C49 20 41 17 32 17S15 20 9 31z"/><path d="M7 30l25 12 25-12" fill="none" class="ls"/><path class="g" d="M32 2l5 9h-10z"/><path class="g" d="M34 44h7v5h-7z"/>',
  gardes:
    '<path class="i" d="M11 9c8 1 15-1 21-5 6 4 13 6 21 5 1 23-4 40-21 51C15 49 10 32 11 9z"/><path class="g" d="M28.500 12h7v12H47v7H35.500v20h-7V31H17v-7h11.500z"/>',
  chevaliers:
    '<path class="i" d="M18 58h32c1-9-4-14-3-25C48 18 40 9 28 9l-3-7-5 9C14 16 12 25 7 33c-2 4 1 8 5 7l3-1 3 1 9-6c1 8-9 13-9 24z"/><path class="g" d="M33 9c13 0 21 9 20 24 0 8 3 12 3 20h-5c0-9-4-13-3-22 1-11-5-19-15-22z"/><circle class="k" cx="25" cy="20" r="2.600"/><path class="k" d="M12 35l4-2 1 1.500-4 2z"/>',
  griffons:
    both(
      '<path class="i" d="M29 34C23 17 13 8 1 7c3 5 2 8 1 11 4 1 5 4 4 7 4 0 6 3 6 6 4-1 6 1 7 5 3-1 5 1 6 4z"/>',
    ) +
    '<path class="i" d="M24 24c0-9 5-14 12-13 6 1 9 5 13 9l-7 1c1 4-1 7-3 10 5 9 3 19-7 29-9-9-11-20-6-29-1-2-2-4-2-7z"/><path class="g" d="M39 13c5 1 9 4 13 11-5-2-8-2-11 0z"/><circle class="k" cx="36" cy="18" r="2"/>',
  maraudeurs: both(
    '<g transform="rotate(38 32 34)"><path class="i" d="M30 6h4v54h-4z"/><path class="i" d="M35 8c8-3 13-2 17 1-3 6-3 11 0 17-5 3-10 3-17 0z"/></g>',
  ),
  cracheurs:
    '<path class="i" d="M33 3c3 12 18 18 18 36 0 12-8 21-19 21S13 51 13 39c0-9 5-13 8-21 3 3 5 6 5 10 5-6 8-14 7-25z"/><path class="g" d="M33 28c2 7 9 10 9 19 0 6-4 10-10 10s-10-4-10-10c0-5 3-7 5-11 1 2 2 3 2 5 3-3 4-7 4-13z"/>',
  molosses:
    '<path class="i" d="M8 4l15 12c6-2 12-2 18 0L56 4l-3 27-9 11-4 14-8 5-8-5-4-14-9-11z"/><path class="r" d="M16 27l11 5-3 4c-4-1-7-4-8-9zM48 27l-11 5 3 4c4-1 7-4 8-9z"/><path class="k" d="M27 46h10l-5 6z"/><path class="k" d="M24 54l3 1 1 4zM40 54l-3 1-1 4z"/>',
  maudits:
    both('<path class="i" d="M20 24C8 24 2 16 3 3c5 8 11 10 20 10z"/>') +
    '<path class="i" d="M32 7c12 0 18 8 18 20v14L40 58H24L14 41V27C14 15 20 7 32 7z"/><path class="k" d="M18 29l12 4v5l-10-3zM46 29l-12 4v5l10-3zM30 41h4v17h-4z"/><path class="g" d="M30 5h4v24h-4z"/>',
  demon:
    both(wing) +
    both('<path class="g" d="M27 23C19 21 17 13 20 4c2 6 6 9 11 11z"/>') +
    '<path class="i" d="M32 14c8 0 12 6 11 14-1 6-3 9-4 15l-7 15-7-15c-1-6-3-9-4-15-1-8 3-14 11-14z"/><path class="r" d="M24 27l7 4-1 3c-4 0-6-3-6-7zM40 27l-7 4 1 3c4 0 6-3 6-7z"/><path class="k" d="M27 41h10l-2 3-1.500-1-1.500 3-1.500-3-1.500 1z"/>',
  lanciers:
    '<path class="i" d="M30.400 24h3.200v38h-3.200z"/><path class="i" d="M32 1c8 9 9 17 0 28-9-11-8-19 0-28z"/>' +
    both('<path class="g" d="M31 48C20 48 13 41 12 29c11 1 18 8 19 19z"/>') +
    '<path class="k" d="M31.300 7h1.400v18h-1.400z"/>',
  archers:
    '<path class="i" d="M17 3c27 5 37 32 26 58l-4-2C47 36 38 15 15 8z"/><path d="M17 6l23 54" fill="none" class="ls"/><path class="g" d="M5 43L48 20l-3-5 14-2-7 12-3-3L7 46z"/>',
  danselames: both(
    '<path class="i" d="M8 2c20 8 34 22 41 42l-5 3C36 30 25 18 8 2z"/><path class="g" d="M39 50l13-8 2 3-13 8z"/><path class="i" d="M48 49l4-2 6 11-4 3z"/>',
  ),
  cerfs:
    both('<path class="g" d="M28 27C15 25 8 17 8 3h4c0 4 1 7 3 10V4h4c0 7 2 12 6 15l1-10h4z"/>') +
    both('<path class="i" d="M25 30l-14-4c2 7 7 10 14 10z"/>') +
    '<path class="i" d="M32 23c7 0 10 4 9 11l-4 19c-2 6-8 6-10 0l-4-19c-1-7 2-11 9-11z"/><path class="k" d="M25 35l5 2-2 3zM39 35l-5 2 2 3zM29 53h6l-3 4z"/>',
  ancien:
    '<path class="g" d="M32 2c7 0 11 3 13 8 8 0 14 5 14 12 0 8-6 12-13 12H18C11 34 5 30 5 22c0-7 6-12 14-12 2-5 6-8 13-8z"/><path class="i" d="M22 28l5 4V20h4v10h3V18h4v14l5-4 3 3-6 8c0 10 2 16 10 22H14c8-6 10-12 10-22l-6-8z"/><path class="k" d="M26 39l5 2-1 3c-2 0-4-2-4-5zM38 39l-5 2 1 3c2 0 4-2 4-5zM28 50c3-2 5-2 8 0v2h-8z"/>',
  miliciens:
    '<path class="i" d="M30 20h4v42h-4z"/><path class="i" d="M30 22C26 14 30 4 40 2c-3 5-2 8 2 9l8-2-4 8c-3 5-7 6-12 6z"/><path class="g" d="M26 30h12v4H26z"/>',
  chasseurs:
    '<path class="i" d="M46 3C19 8 9 35 20 61l4-2C17 36 26 15 48 8z"/><path d="M46 6L23 60" fill="none" class="ls"/><path class="g" d="M59 30v5H22v6L8 32.500 22 24v6z"/>',
  mercenaires:
    '<path class="i" d="M30 2h4v60h-4z"/><path class="i" d="M34 14c8-6 15-6 20-2-4 7-4 13 0 20-6 4-13 3-20-3zM30 18L14 14l4 8-4 8 16-4z"/><path class="g" d="M27 34h10v4H27z"/>',
  cavaliers:
    '<path class="i" d="M12 8c26 2 42 18 40 44l-5 1C46 32 34 18 12 14z"/><path class="g" d="M36 48l22 2-1 5-22-2z"/><path class="i" d="M44 54l6 1-1 8-6-1z"/><path class="g" d="M8 34h16v4H8zM12 44h16v4H12z"/>',
  ours:
    both('<circle class="i" cx="15" cy="15" r="9"/>') +
    '<path class="i" d="M32 9c15 0 24 11 22 26-1 13-11 24-22 24S11 48 10 35C8 20 17 9 32 9z"/><circle class="k" cx="23" cy="28" r="3"/><circle class="k" cx="41" cy="28" r="3"/><ellipse class="g" cx="32" cy="44" rx="11" ry="9"/><path class="k" d="M27 39h10l-5 6z"/>',
  troll:
    both('<path class="i" d="M16 26L3 18l8 18z"/><path class="g" d="M22 58l3-15 5 9z"/>') +
    '<path class="i" d="M32 6c13 0 18 9 18 22v14L42 56H22l-8-14V28C14 15 19 6 32 6z"/><path class="k" d="M20 25l9 3v4l-9-2zM44 25l-9 3v4l9-2zM22 47h20v3H22z"/><path class="g" d="M29 28h6l4 13H25z"/>',
  vouivre:
    both(wing) +
    '<path class="i" d="M32 8l7 9-2 12c7 9 2 17-5 19 6 3 12 1 16-3-1 10-12 16-21 11-9-6-2-16 1-20-4-6-3-12-3-19z"/><path class="g" d="M27 11l-5-9 8 6zM37 11l5-9-8 6z"/><circle class="k" cx="32" cy="18" r="2.500"/>',
  cyclope:
    '<path class="i" d="M32 5c14 0 21 10 21 24 0 17-9 30-21 30S11 46 11 29C11 15 18 5 32 5z"/><circle class="g" cx="32" cy="25" r="11"/><circle class="k" cx="32" cy="25" r="5"/><path class="k" d="M22 46h20v4H22z"/>',
};
const CREST = { royaume: 'gardes', chaos: 'maudits', elfes: 'cerfs', neutre: 'miliciens' };
const MARK = {
  flee: '<path d="M-3-5v11M-3-5h7l-2 2.500 2 2.500h-7" />',
  def: '<path d="M-4-4.500h8c0 5-1 8-4 10-3-2-4-5-4-10z"/>',
  up: '<path d="M0 5v-9M-4-1l4-4 4 4"/>',
  down: '<path d="M0-5v9M-4 1l4 4 4-4"/>',
  root: '<path d="M-5 4c3-8 7 0 10-8M-2 0l-2-3M2 0l2 3"/>',
};
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const die = (v, cls) =>
  `<svg class="die ${cls}" viewBox="0 0 20 20"><rect x="1" y="1" width="18" height="18" rx="4"/>${PIPS[v].map(p => `<circle cx="${5 + (p % 3) * 5}" cy="${5 + ((p / 3) | 0) * 5}" r="1.900"/>`).join('')}</svg>`;
