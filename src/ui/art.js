// Pictures and sounds dropped into art/ are put here by build.mjs. Anything missing falls back to the drawings and sounds made by the code.
const FILES = ART_FILES;
const blobUrl = u => {
  const [h, b] = u.split(','),
    s = atob(b),
    a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return URL.createObjectURL(new Blob([a], { type: h.slice(5, h.indexOf(';')) }));
};
const ART = Object.fromEntries(
  Object.entries(FILES.img).map(([k, [u, w, h]]) => {
    const src = blobUrl(u),
      im = new Image();
    im.src = src;
    return [k, { src, w, h, im }];
  }),
);
const SOUNDS = Object.fromEntries(Object.entries(FILES.snd).map(([k, list]) => [k, list.map(blobUrl)]));
// A picture standing on 0,0, as tall as asked but never too wide.
const stand = (a, H) => {
  const s = Math.min(H / a.h, (H * 1.2) / a.w),
    w = a.w * s,
    h = a.h * s;
  return `<image class="pic" href="${a.src}" x="${(-w / 2).toFixed(1)}" y="${(-h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`;
};
// Menus: the painted pictures become CSS variables, and the page gets dressed only when they are all there.
const MENU = ['accueil', 'royaume', 'chaos', 'elfes', 'victoire', 'defaite', 'parchemin', 'cuir'];
const DRESSED = MENU.every(k => ART['fond-menu-' + k]);
if (DRESSED) {
  for (const k of MENU)
    document.documentElement.style.setProperty('--p-' + k, `url(${ART['fond-menu-' + k].src})`);
  for (const k of ['horizon', 'campagne', 'bataille', 'entrainement'])
    if (ART['fond-menu-' + k])
      document.documentElement.style.setProperty('--p-' + k, `url(${ART['fond-menu-' + k].src})`);
  document.body.classList.add('dressed');
}
const poster = (k, title = '') =>
  DRESSED ? `<div class="poster" style="background-image:var(--p-${k})">${title}</div>` : '';
// Small painted icons in the text: gold, magic. The word stays for screen readers, and shows when there is no picture.
const glyph = (k, word) =>
  ART[k] ? `<img class="glyph" src="${ART[k].src}" alt="${word}" title="${word}">` : ` ${word}`;
const GOLD = glyph('icone-or', 'or'),
  LOGO = ART.titre ? `<img class="logo" src="${ART.titre.src}" alt="EoGIS Conquest">` : '';
