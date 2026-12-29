import { FACTIONS, PLAYABLE, UNITS } from './armies.js';
import { MAP } from './map.js';
import { ARTS, GOAL, GREAT, GROUPS, HOME, LEVELS, LINKS, PASS, SEA, SKILLS, WORKS, WORK_MAX, autoPlay, bestRecruits, bonus, build, byId, canRecruit, check, choices, counsel, defence, defenders, go, greats, growth, hire, heroCost, heroSeat, income, lands, learn, list, lordAt, lords, moves, needsHero, newCampaign, newWeek, openBattle, power, price, recruit, refresh, rival, setBattle, settle, speedOf, strength, units, workCost, xpFor, yields } from './world.js';
import { ART, GOLD, poster, stand } from './art.js';
import { AX, AY, PAINTED, paintMap } from './atlas.js';
import { CREST } from './icons.js';
import { lordFigure } from './figures.js';
import { calm, makeFx } from './fx.js';
import { mood, sfx } from './audio.js';
import { $, blason, colors, icon, menu, plural, start, store } from './app.js';
// The map screen: shows the conquest and turns taps into orders.
let C = null, sel = null, lord = null, view = null, running = false, note = '';
const saved = () => { try { const c = JSON.parse(store.get('conquest')); return c?.v === 1 && !c.over ? refresh(c) : null; } catch { return null; } };
const save = () => store.set('conquest', JSON.stringify(C)), T = k => MAP.terr[k], short = f => f ? FACTIONS[f].short : 'libre';
const men = l => `<div class="men">${l.map(([k, n]) => `<span title="${UNITS[k].name}">${icon(k)}<b>${n}</b></span>`).join('')}</div>`;
const odds = r => r >= 1.7 ? ['yes', 'Très favorable'] : r >= 1.1 ? ['yes', 'Favorable'] : r >= .85 ? ['', 'Incertain'] : ['bad', r >= .65 ? 'Risqué' : 'Perdu d’avance'];

// ---- Map
const TINT = { royaume: '#8fb0e6', chaos: '#e08a78', elfes: '#8ccb98' }, SHIFT = { flandre: [-20, -34], rhenanie: [12, 0], pannonie: [6, 0], aragon: [6, 0] };
const SEASONS = [['printemps', 'pollen'], ['été', null], ['automne', 'leaves'], ['hiver', 'snow']], season = () => SEASONS[Math.floor((C.turn - 1) / 4) % 4];
let sky = null, fires = [];
const laneCurve = e => { const [a, b] = e.split('-').map(T); return [a, { x: (a.x + b.x) / 2 + (a.y - b.y) * .16, y: (a.y + b.y) / 2 + (b.x - a.x) * .16 }, b]; }, along = ([a, m, b], t) => [(1 - t) ** 2 * a.x + 2 * t * (1 - t) * m.x + t * t * b.x, (1 - t) ** 2 * a.y + 2 * t * (1 - t) * m.y + t * t * b.y];
function drawMap() {
  const castle = '<path d="M-11 8V-6h4v3h3v-9h8v9h3v-3h4V8z"/><path d="M-2 8V3a2 2 0 0 1 4 0V8z" class="door"/><path class="pole" d="M0-12V-24"/><path class="flag" d="M0-24L12-20.500L0-17z"/>', lane = c => SEA.map(e => { const [a, m, b] = laneCurve(e); return `<path class="lane${c}" d="M${a.x} ${a.y}Q${m.x} ${m.y} ${b.x} ${b.y}"/>`; }).join('');
  const peak = '<path class="ink" d="M-19 8L-9-10L-3-2L6-17L20 8z"/><path class="cap" d="M6-17L11-8L7-10L3-7L1-9zM-9-10L-6-5L-9-6L-12-5z"/>', mid = e => MAP.adj[e] || MAP.adj[e.split('-').reverse().join('-')], keys = Object.keys(MAP.terr);
  // Small woods and hills scattered inside the lands, away from the towns; sea points for the waves.
  const g = document.createElement('canvas').getContext('2d'), shapes = keys.map(k => [k, new Path2D(T(k).d)]), far = new Path2D(MAP.land), waves = [], bits = []; let q = 77; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 900; n++) {
    const x = rnd() * MAP.w, y = rnd() * MAP.h, hit = shapes.find(z => g.isPointInPath(z[1], x, y)); if (!hit) { if (waves.length < 90 && !g.isPointInPath(far, x, y)) waves.push([x, y, rnd() * 6]); continue; }
    if (bits.length > 190 || keys.some(k => Math.hypot(T(k).x - x, (T(k).y - y - 4) * 1.300) < 34) || bits.some(b => Math.hypot(b[0] - x, b[1] - y) < 17)) continue; const gr = T(hit[0]).group; bits.push([x, y, gr === 'nord' || gr === 'levant' ? (rnd() < .8 ? 'fir' : 'hill') : gr === 'orient' || gr === 'hispanies' ? (rnd() < .6 ? 'hill' : 'oak') : rnd() < .65 ? 'oak' : 'hill']);
  }
  const bit = { fir: '<path d="M0-11L4-2H-4zM0-6L5 3H-5z" class="fir"/>', oak: '<path d="M-.8 4V0H.8V4z" fill="#5b3f26"/><circle cy="-3" r="4.500" class="oak"/>', hill: '<path d="M-7 3Q-1-8 7 3" class="hil"/>' };
  const passes = PASS.map(mid).filter(Boolean), pic = (n, h) => stand(ART['carte-' + n], h);
  $('map').classList.toggle('painted', PAINTED);
  $('map').innerHTML = `<svg id="mapsvg" role="img" aria-label="Carte des territoires"><defs><radialGradient id="sg" gradientUnits="userSpaceOnUse" cx="480" cy="500" r="900"><stop offset="0" stop-color="#8fc0c9"/><stop offset="1" stop-color="#3f7888"/></radialGradient></defs><rect x="-600" y="-600" width="2300" height="2200" fill="${PAINTED ? '#14252c' : 'url(#sg)'}"/>
  ${PAINTED ? `<image id="atlas" x="${-AX}" y="${-AY}" width="${MAP.w + 2 * AX}" height="${MAP.h + 2 * AY}"/>` : `<g class="shore">${keys.map(k => `<path d="${T(k).d}"/>`).join('')}<path d="${MAP.land}"/></g><path class="far" d="${MAP.land}"/>`}
  <g transform="translate(66 330) scale(1.500)" class="rose"><circle r="21"/><path d="M0-31L5-5L0 0L-5-5zM0 31L5 5L0 0L-5 5zM-31 0L-5-5L0 0L-5 5zM31 0L5-5L0 0L5 5z"/><text y="-34">N</text></g>
  ${ART['carte-serpent'] ? `<g transform="translate(105 575)"><g class="sea">${pic('serpent', 52)}</g></g>` : '<path class="serpent" d="M70 560q8-22 20 0t20 0t20 0q6-26 22-20l10 4l-8 5q-8 1-10 14"/>'}
  ${lane('')}<g id="lands">${keys.map(k => `<path class="land" data-k="${k}" d="${T(k).d}"/>`).join('')}</g>${lane(' over')}<g class="bits">${PAINTED ? '' : bits.map(([x, y, k]) => `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})">${bit[k]}</g>`).join('')}</g>
  <g class="peaks">${PAINTED ? '' : passes.map(m => `<g transform="translate(${m[0]} ${m[1]})">${peak}</g>`).join('')}</g><g id="marks"></g></svg>
  <svg id="maptop" aria-hidden="true">${keys.map(k => `<g class="town" id="tw-${k}" transform="translate(${T(k).x} ${T(k).y})">${GREAT.includes(k) ? (ART['carte-cite-neutre'] ? '<g transform="translate(0 9)" class="cite"></g>' : `<g class="castle">${castle}</g>`) : ART['carte-village'] ? `<g transform="translate(0 7)">${pic('village', 21)}</g>` : '<path class="hut" d="M-6 4V-1L0-6L6-1V4z"/>'}<text x="${SHIFT[k]?.[0] || 0}" y="${21 + (SHIFT[k]?.[1] || 0)}">${T(k).name}</text></g>`).join('')}<g id="lords"></g></svg><div class="tint"></div><div class="zoom"><button data-z=".7" aria-label="Agrandir">+</button><button data-z="1.430" aria-label="Réduire">−</button></div>`;
  if (PAINTED) paintMap(bits, passes).then(u => $('atlas')?.setAttribute('href', u));
  sky = makeFx($('map'), () => { const w = $('map').clientWidth, h = $('map').clientHeight, k = w / view.w; return { s: k, x: -(view.x - view.w / 2) * k, y: -(view.y - view.w * h / w / 2) * k }; });
  const ships = SEA.filter((e, i) => i % 2 === 0).map((e, i) => [laneCurve(e), i * .37, .018 + (i % 3) * .005]), clouds = Array.from({ length: 6 }, (_, i) => [i * 260, 90 + (i * 197) % 800, 5 + (i % 3) * 2.5, .8 + (i % 4) * .22]);
  sky.scenery([
    (g, t) => { g.strokeStyle = '#eaf6f7'; g.lineWidth = 1.4; g.lineCap = 'round'; for (const [x, y, p] of waves) { const a = Math.sin(t * .9 + p); if (a < .1) continue; g.globalAlpha = a * .6; g.beginPath(); g.arc(x - 4, y, 4, Math.PI, 0); g.arc(x + 4, y, 4, Math.PI, 0); g.stroke(); } },
    (g, t) => { for (const [c, p, v] of ships) { const u = (t * v + p) % 2, k = u > 1 ? 2 - u : u; if (k < .1 || k > .9) continue; const [x, y] = along(c, k), [x2] = along(c, k + .01), d = (x2 > x ? 1 : -1) * (u > 1 ? -1 : 1); g.save(); g.globalAlpha = Math.min(1, (k - .1) * 12, (.9 - k) * 12); g.translate(x, y + Math.sin(t * 2 + p) * 1.2); g.scale(d * 1.150, 1.150); g.rotate(Math.sin(t * 1.6 + p) * .06); if (ART['carte-bateau']) { const a = ART['carte-bateau'], h = 27; g.drawImage(a.im, -a.w * h / a.h / 2, 7 - h, a.w * h / a.h, h); g.restore(); continue; } g.fillStyle = '#5a3a20'; g.strokeStyle = '#241a14'; g.lineWidth = .8; g.beginPath(); g.moveTo(-10, 0); g.lineTo(11, -1); g.quadraticCurveTo(7, 6, 0, 6); g.quadraticCurveTo(-8, 6, -10, 0); g.fill(); g.stroke(); g.fillStyle = '#fbf3dc'; g.beginPath(); g.moveTo(-6, -2); g.quadraticCurveTo(7, -9, -4, -17); g.quadraticCurveTo(0, -9, -6, -2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(2, -2); g.quadraticCurveTo(13, -7, 3, -14); g.quadraticCurveTo(6, -8, 2, -2); g.fill(); g.stroke(); g.restore(); } },
    (g, t) => { const now = performance.now(); fires = fires.filter(f => f.until > now); for (const f of fires) if (Math.random() < .35) sky.add({ kind: 'dot', x: f.x + (Math.random() - .5) * 16, y: f.y, vx: 5, vy: -20, life: 1.6, size: 4, grow: 1.6, fade: 1, alpha: .6, color: Math.random() < .35 ? '#ff8a3a' : '#5b524c' }); },
    (g, t) => { for (const [x0, y, v, k] of clouds) { const x = (x0 + t * v) % (MAP.w + 500) - 250; for (const [c, dx, dy, a] of [['#10252b', 16, 34, .1], ['#ffffff', 0, 0, .25]]) { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); for (const [cx, cy, r] of [[-34, 4, 17], [-14, -5, 23], [12, -2, 26], [36, 5, 16]]) { g.moveTo(x + dx + (cx + r) * k, y + dy + cy * k); g.arc(x + dx + cx * k, y + dy + cy * k, r * k, 0, 7); } g.fill(); } } },
    (g, t) => { g.strokeStyle = '#1f2a2e'; g.lineWidth = 1.3; for (const [y0, v, p] of [[330, 21, 0], [640, 17, 700]]) { const x = (t * v + p) % (MAP.w + 300) - 150; g.globalAlpha = .75; for (const [dx, dy] of [[0, 0], [-9, -6], [-9, 7], [-18, -12], [-19, 13]]) { const f = Math.sin(t * 7 + dx) * 2.600; g.beginPath(); g.moveTo(x + dx - 4, y0 + dy - f + Math.sin(t * .4) * 20); g.lineTo(x + dx, y0 + dy + Math.sin(t * .4) * 20); g.lineTo(x + dx + 4, y0 + dy - f + Math.sin(t * .4) * 20); g.stroke(); } } },
  ]);
  sky.sky(season()[1]);
}
const battleAt = (k, big) => { const { x, y } = T(k); sfx('clash'); fires.push({ x, y: y - 4, until: performance.now() + (big ? 14000 : 7000) }); sky.burst(x, y - 8, { n: big ? 34 : 18, kind: 'spark', color: ['#fff6cf', '#ffd25a', '#ff8a3a'], v: 150, life: .5, size: 2, drag: 2 }); sky.add({ kind: 'ring', x, y, r: 44, color: '#fff3c4', size: 5, life: .7 }); };
function banner(t, sub) { const e = document.createElement('div'); e.className = 'week'; e.innerHTML = `<strong>${t}</strong><span>${sub}</span>`; $('map').append(e); setTimeout(() => e.remove(), 2200); }
const wait = ms => new Promise(r => setTimeout(r, calm ? ms / 3 : ms));
function setView() {
  const b = $('map').getBoundingClientRect(); if (!b.width) return; const r = b.height / b.width;
  view.w = Math.max(230, Math.min(view.w, Math.max(MAP.w, MAP.h / r))); const h = view.w * r, lim = (v, s, max) => s >= max ? max / 2 : Math.max(s / 2 - 20, Math.min(max + 20 - s / 2, v));
  view.x = lim(view.x, view.w, MAP.w); view.y = lim(view.y, h, MAP.h); for (const id of ['mapsvg', 'maptop']) $(id).setAttribute('viewBox', `${view.x - view.w / 2} ${view.y - h / 2} ${view.w} ${h}`); sky?.wake();
}
function look(k) { view.x = T(k).x; view.y = T(k).y; setView(); }
function drawState() {
  for (const p of document.querySelectorAll('#lands .land')) { const o = C.terr[p.dataset.k].o; p.style.fill = PAINTED ? (o ? { royaume: '#1a5cff', chaos: '#d42a1c', elfes: '#13a05a' }[o] : '') : TINT[o] || ''; }
  const R = lord ? moves(C, lord) : new Map(), m = [];
  for (const [k, v] of R) m.push(`<path class="${v.attack ? 'att' : 'mov'}" d="${T(k).d}"/>`);
  if (sel) m.push(`<path class="sel" d="${T(sel).d}"/>`); $('marks').innerHTML = m.join('');
  for (const k of GREAT) { const o = C.terr[k].o, e = $('tw-' + k); e.style.setProperty('--c', o ? FACTIONS[o].color : '#8a8272'); const c = e.querySelector('.cite'), n = 'carte-cite-' + (o || 'neutre'); if (c && c.dataset.n !== n) { c.dataset.n = n; c.innerHTML = stand(ART[n] || ART['carte-cite-neutre'], 44); } }
  // Heroes keep their element from one drawing to the next, so that they ride across the map.
  for (const f of PLAYABLE) for (const h of C.fac[f].heroes) {
    let e = $('L-' + h.id); if (!h.at) { e?.remove(); continue; }
    if (!e) { e = document.createElementNS('http://www.w3.org/2000/svg', 'g'); e.id = 'L-' + h.id; e.style.cssText = colors(f); e.innerHTML = `<ellipse class="halo" cy="1" rx="21" ry="10"/><ellipse class="coin" rx="16" ry="7"/><g transform="translate(0 2) scale(.72)">${lordFigure(f)}</g><circle class="can" cx="17" cy="-30" r="5"/>`; $('lords').append(e); }
    e.setAttribute('class', `lord${h === lord ? ' on' : ''}${h.f === C.me && h.mv > 0 && !running ? ' ready' : ''}`); e.dataset.k = h.at; e.style.transform = `translate(${T(h.at).x + (GREAT.includes(h.at) ? 25 : 16)}px,${T(h.at).y + 3}px)`;
  }
}
function drawConquest() {
  drawState(); const F = C.fac[C.me];
  $('round').textContent = `Semaine ${C.turn}, ${season()[0]}`; $('map').dataset.season = ['printemps', 'ete', 'automne', 'hiver'][SEASONS.indexOf(season())];
  $('purse').innerHTML = `<span><b>${F.gold}</b>${GOLD} <i>+${income(C, C.me)}</i></span><span>${ART['carte-cite-neutre'] ? `<img class="glyph city" src="${ART['carte-cite-neutre'].src}" alt="">` : ''}<b>${greats(C, C.me).length}</b> sur ${GOAL} grandes cités</span>`;
  for (const b of $('orders').children) b.disabled = running; drawPanel();
}
const heroCard = h => { const b = bonus(h), own = h.f === C.me; return `<h4 class="who"><svg viewBox="-30 -62 62 66" aria-hidden="true">${lordFigure(h.f)}</svg>${h.name}</h4><p class="sub">Niveau ${h.lvl}, ${h.xp} sur ${xpFor(h.lvl)} d’expérience${own ? `, ${h.mv ? plural(h.mv, 'déplacement') + (h.mv > 1 ? ' restants' : ' restant') : 'plus de déplacement cette semaine'}` : ''}</p>${men(own ? list(h) : [])}${Object.entries(h.sk).map(([k, n]) => `<p><b>${SKILLS[k][0]}${n > 1 ? ' ' + n : ''}.</b> ${SKILLS[k][1]}${n > 1 ? ', ' + n + ' fois' : ''}.</p>`).join('')}${h.arts.map(k => `<p><b>${ARTS[k][0]}.</b> ${ARTS[k][1]}.</p>`).join('')}`; };
// The hero who would act on the selected land: the chosen one if possible, else any that can.
function agent(k) { if (lord && lord.at && moves(C, lord).has(k)) return lord; return lords(C, C.me).find(h => moves(C, h).has(k)) || null; }
function drawPanel() {
  const el = $('panel'), tip = note ? `<p class="note">${note}</p>` : ''; if (!sel) { el.innerHTML = tip || '<p>Touchez un territoire pour voir ce qu’il contient.</p>'; return; }
  const k = sel, t = C.terr[k], here = lordAt(C, k), mine = t.o === C.me, G = T(k).group, all = Object.keys(MAP.terr).filter(x => T(x).group === G), held = all.filter(x => C.terr[x].o === C.me).length, a = running ? null : agent(k), mv = a && moves(C, a).get(k); let act = '', info = '';
  if (mv?.attack) { const [c, w] = odds(strength(a) / Math.max(1, defence(C, k))); info = `<p>Attaque de ${a.name} : <em class="${c}">${w}</em></p>`; act = `<button class="main" data-o="attack">Attaquer</button>`; }
  else if (mv) act = `<button class="main" data-o="go">Envoyer ${a.name.split(' ')[0]} ici</button>`;
  else if (!mine) info = '<p class="sub">Aucun de vos héros ne peut l’atteindre cette semaine.</p>';
  if (mv && !mv.attack && lord !== a) info += `<p class="sub">${a.name} peut s’y rendre.</p>`;
  if (mv && Object.keys(LINKS[k]).some(n => n === (mv.from) && LINKS[k][n] !== 'route')) info += `<p class="sub">${LINKS[k][mv.from] === 'mer' ? 'Par la mer' : 'Par un col de montagne'} : le voyage prend tout le déplacement restant.</p>`;
  if (here?.f === C.me && !running) { if (canRecruit(C, here)) act += '<button class="main" data-o="recruit">Recruter</button>'; else info += '<p class="sub">On recrute dans les grandes cités que vous tenez.</p>'; if (here.due) act += '<button class="main" data-o="learn">Nouvelle compétence</button>'; }
  const loot = !t.loot ? '' : typeof t.loot === 'string' ? `<p><b>Trésor gardé : ${ARTS[t.loot][0]}.</b> ${ARTS[t.loot][1]}.</p>` : `<p>Butin : ${t.loot}${GOLD}</p>`;
  el.innerHTML = `${tip}<h3>${T(k).name}</h3><p class="sub">${T(k).city}${GREAT.includes(k) ? ', grande cité' : ''}. ${mine ? 'À vous' : t.o ? FACTIONS[t.o].name : 'Territoire libre'}, ${yields(k)}${GOLD} par semaine.</p>
  ${act ? `<div class="acts">${act}</div>` : ''}${info}${here && mine ? heroCard(here) : ''}${loot}<h4>${mine ? 'Garnison' : 'Défenseurs'}</h4>${here && !mine ? `<p>${here.name}, niveau ${here.lvl}, commande sur place.</p>` : ''}${men(mine ? defendersOnly(k) : defenders(C, k))}<p class="sub">${GROUPS[G][0]} : ${held} sur ${all.length} à vous. Les tenir toutes rapporte ${GROUPS[G][1]}${GOLD} de plus.</p>`;
}
const defendersOnly = k => { const h = lordAt(C, k); if (!h) return defenders(C, k); const own = Object.fromEntries(list(h)); return defenders(C, k).map(([u, n]) => [u, n - (own[u] || 0)]).filter(x => x[1] > 0); };
function pickLand(k) { if (running || !k) return; note = ''; sel = k; const h = lordAt(C, k); if (h?.f === C.me && !(lord && lord !== h && moves(C, lord).has(k))) lord = h; drawConquest(); $('panel').scrollTop = 0; }

// ---- Pointer: one finger moves the map, two fingers zoom, a short tap selects
{
  const P = new Map(); let moved = 0, gap = 0;
  $('map').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) moved = 0; else moved = 99; gap = 0; });
  addEventListener('pointermove', e => {
    if (!P.has(e.pointerId) || !view) return; const o = P.get(e.pointerId), s = view.w / $('map').clientWidth, dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += Math.hypot(dx, dy); P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) view.w *= gap / g; gap = g; }
    if (moved > 8) { view.x -= dx * s / P.size; view.y -= dy * s / P.size; setView(); }
  });
  const up = e => { if (!P.delete(e.pointerId)) return; gap = 0; if (e.type === 'pointerup' && moved <= 8 && !P.size) pickLand(document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-k]')?.dataset.k); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $('map').addEventListener('wheel', e => { e.preventDefault(); view.w *= e.deltaY > 0 ? 1.15 : .87; setView(); }, { passive: false });
  $('map').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) { view.w *= +b.dataset.z; setView(); } });
  addEventListener('resize', () => { if (C && !$('conquest').hidden) setView(); });
}

// ---- Dialogs
function ask(html, buttons) { return new Promise(r => { const d = $('ask'); d.innerHTML = html + `<div class="foot">${buttons.map(([v, t], i) => `<button data-v="${v}" class="${i ? '' : 'main'}">${t}</button>`).join('')}</div>`; d.oncancel = e => e.preventDefault(); d.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { d.close(); r(b.dataset.v); } }; if (!d.open) d.showModal(); d.scrollTop = 0; }); }
async function levelUp(h) {
  while (h.due > 0) { sfx('level'); const o = choices(C, h); if (!o.length) { h.due = 0; break; } const v = await ask(`<h2>${h.name} passe au niveau ${h.lvl - h.due + 1}</h2><p>Choisissez une compétence.</p>${o.map(s => `<p><b>${SKILLS[s][0]}.</b> ${SKILLS[s][1]}.</p>`).join('')}`, o.map(s => [s, SKILLS[s][0]])); learn(h, v); }
  save();
}
async function hireTroops(h) {
  const f = h.f, F = C.fac[f], n = bestRecruits(C, h), d = $('ask');
  await new Promise(done => {
    const draw = () => {
      const p = price(f, n);
      d.innerHTML = `<h2>Recruter à ${T(h.at).city}</h2><p>Vous avez ${F.gold}${GOLD}. De nouvelles recrues arrivent chaque semaine.</p><div class="shop">${units(f).map((u, i) => { const max = Math.floor(F.pool[i]); return `<div>${`<div class="crest" style="${colors(f)}">${icon(u.k)}</div>`}<span><b>${u.name}</b><small>${u.cost}${GOLD} pièce, ${max} disponible${max > 1 ? 's' : ''}, ${h.army[i]} dans l’armée</small></span><button data-i="${i}" data-d="-1" ${n[i] ? '' : 'disabled'} aria-label="Moins">−</button><output>${n[i]}</output><button data-i="${i}" data-d="1" ${n[i] < max && p + u.cost <= F.gold ? '' : 'disabled'} aria-label="Plus">+</button></div>`; }).join('')}</div><div class="foot"><button class="main" data-v="ok" ${p ? '' : 'disabled'}>Recruter pour ${p}${GOLD}</button><button data-v="no">Fermer</button></div>`;
    };
    draw(); d.oncancel = () => done(); d.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i) { n[b.dataset.i] += +b.dataset.d; draw(); return; } if (b.dataset.v === 'ok') { recruit(C, h, n); sfx('coin'); sfx('rally', .3); } d.close(); done(); }; if (!d.open) d.showModal(); d.scrollTop = 0;
  }); save(); drawConquest();
}
async function realm() {
  for (;;) {
    const F = C.fac[C.me], seat = heroSeat(C, C.me), hc = heroCost(C, C.me), n = lords(C, C.me).length, g = growth(C, C.me);
    const d = $('ask'), v = await new Promise(r => {
      d.innerHTML = `${poster(C.me)}<h2>${FACTIONS[C.me].name}</h2><p>${F.gold}${GOLD}, ${income(C, C.me)} de plus chaque semaine. Recrues par semaine : ${units(C.me).map((u, i) => `${g[i] >= 1.5 ? Math.round(g[i]) : 'quelques'} ${u.name.toLowerCase()}`).join(', ')}.</p>
      <div class="shop">${Object.entries(WORKS).map(([w, x]) => { const l = F.works[w], c = workCost(C, C.me, w); return `<div><span><b>${x[0]}${l ? ', niveau ' + l : ''}</b><small>${x[1]}</small></span><button data-v="${w}" ${l < WORK_MAX && F.gold >= c ? '' : 'disabled'}>${l < WORK_MAX ? c + GOLD : 'Complet'}</button></div>`; }).join('')}<div><span><b>Nouveau héros</b><small>${n >= 3 ? 'Vous en avez déjà trois.' : seat ? `Il arrive à ${T(seat).city} avec une petite troupe.` : 'Il faut une grande cité sans héros.'}</small></span><button data-v="hero" ${n < 3 && seat && F.gold >= hc ? '' : 'disabled'}>${hc}${GOLD}</button></div></div>
      <h3>Les puissances</h3><table>${PLAYABLE.map(f => `<tr><td>${FACTIONS[f].name}</td><td>${C.fac[f].out ? 'vaincue' : `${plural(lands(C, f).length, 'territoire')}, ${plural(greats(C, f).length, 'grande')} cité${greats(C, f).length > 1 ? 's' : ''}`}</td></tr>`).join('')}</table><div class="foot"><button class="main" data-v="">Fermer</button></div>`;
      d.oncancel = () => r(''); d.onclick = e => { const b = e.target.closest('[data-v]'); if (b) r(b.dataset.v); }; if (!d.open) d.showModal(); d.scrollTop = 0;
    });
    if (!v) { d.close(); break; } if (v === 'hero') { const h = hire(C, C.me); lord = h; sel = h.at; sfx('rally'); } else { build(C, C.me, v); sfx('build'); } save(); drawConquest();
  }
}

// ---- Orders
const screen = on => { if (on) mood('map', C.me); document.body.classList.toggle('conquest', on); $('conquest').hidden = !on; };
const fight = B => new Promise(r => { screen(false); start({ battle: B, S: openBattle(C, B), done: S => { screen(true); setView(); r(S); } }); });
const losses = (S, side) => S.units.filter(u => u.side === side).map(u => `<tr><td>${u.T.name}</td><td>${u.w > 0 ? count(u) : 0} sur ${u.T.n}</td></tr>`).join('');
async function battle(B, human) { const S = human ? await fight(B) : autoPlay(openBattle(C, B)); return { S, R: settle(C, B, S) }; }
async function report(S, R, auto) {
  const h = byId(C, R.h), ok = S.over.win === 0;
  if (auto || R.art || R.gold) await ask(`${poster(ok ? 'victoire' : 'defaite')}<h2>${ok ? 'Victoire' : 'Défaite'} : ${T(R.k).name}</h2><p>${R.text}.</p>${R.f === C.me && R.art ? `<p><b>Vous trouvez : ${ARTS[R.art][0]}.</b> ${ARTS[R.art][1]}.</p>` : ''}${R.f === C.me && R.gold ? `<p>Butin : ${R.gold}${GOLD}</p>` : ''}${auto ? `<table><tr><th colspan="2">Votre armée</th></tr>${losses(S, 0)}<tr><th colspan="2">Adversaire</th></tr>${losses(S, 1)}</table>` : ''}`, [['', 'Continuer']]);
  for (const x of [h, lordAt(C, R.k)]) if (x?.at && x.f === C.me && x.due) await levelUp(x);
}
async function attack(h, k) {
  const [c, w] = odds(strength(h) / Math.max(1, defence(C, k))), v = await ask(`<h2>Attaquer ${T(k).name}</h2><p>Rapport de forces : <em class="${c}">${w}</em></p><h3>${h.name}</h3>${men(list(h))}<h3>Défenseurs</h3>${men(defenders(C, k))}`, [['play', 'Mener la bataille'], ['auto', 'Résoudre sans jouer'], ['no', 'Renoncer']]);
  if (v === 'no') return; running = true; drawConquest(); if (v === 'auto') { const a = T(h.at), b = T(k); $('L-' + h.id).style.transform = `translate(${(a.x + b.x * 2) / 3}px,${(a.y + b.y * 2) / 3}px)`; for (let i = 0; i < 4; i++) sfx('gallop', i * .2); look(k); await wait(850); for (let i = 0; i < 3; i++) { battleAt(k, !i); sfx('clang', .1); await wait(420); } } const { S, R } = await battle(setBattle(C, h, k), v === 'play'); running = false; lord = h.at ? h : null; sel = k; note = ''; drawConquest(); save(); if (v === 'auto') sfx(R.won ? 'win' : 'lose'); else battleAt(k, true); await wait(500); await report(S, R, v === 'auto'); drawConquest(); ended();
}
async function endWeek() {
  running = true; note = ''; lord = null; const news = [], mark = C; drawConquest();
  for (const f of PLAYABLE.filter(x => x !== C.me)) {
    let a; while ((a = rival(C, f))) {
      if (C !== mark) return; const mine = C.terr[a.k].o === C.me, d = mine && lordAt(C, a.k); let v = 'auto';
      if (d) { sel = a.k; look(a.k); drawConquest(); const [c, w] = odds(defence(C, a.k) / strength(a.h)); v = await ask(`<h2>${a.h.name} attaque ${T(a.k).name}</h2><p>${d.name} défend la place. Rapport de forces : <em class="${c}">${w}</em></p><h3>Vos défenseurs</h3>${men(defenders(C, a.k))}<h3>Assaillants</h3>${men(list(a.h))}`, [['play', 'Mener la bataille'], ['auto', 'Résoudre sans jouer']]); }
      const { S, R } = await battle(setBattle(C, a.h, a.k), v === 'play'); if (C !== mark) return; news.push([mine, R.text]); if (d) { if (v === 'auto') sfx(S.over.win === 0 ? 'win' : 'lose'); await report(S, R, v === 'auto'); } else if (mine) { look(a.k); if (R.won) sfx('panic', .3); } battleAt(a.k, mine); drawState(); await wait(mine ? 1100 : 480); if (C !== mark) return;
    }
  }
  newWeek(C); running = false; sky.sky(season()[1]); banner(`Semaine ${C.turn}`, `${season()[0]}, ${income(C, C.me)}${GOLD} perçus`); sfx('capture'); sfx('coin', .5); const seen = [...news.filter(x => x[0]), ...news.filter(x => !x[0])]; C.news.splice(0).forEach(x => seen.unshift([true, x]));
  note = `<b>Pendant la semaine.</b> ${seen.length ? seen.map(x => x[0] ? `<strong>${x[1]}</strong>` : x[1]).join('. ') + '.' : 'Rien à signaler.'}`;
  lord = lords(C, C.me)[0] || null; sel = lord?.at || null; if (lord) look(lord.at); save(); drawConquest(); $('panel').scrollTop = 0; ended();
}
function ended() {
  if (!C.over) return; const w = C.over.win === C.me, n = C.turn; store.set('conquest', ''); running = true; sfx(w ? 'win' : 'lose');
  ask(`${poster(w ? 'victoire' : 'defaite')}<h2>${w ? 'Les Sept Cités sont à vous' : 'La conquête est perdue'}</h2><p>${w ? `Votre règne commence après ${plural(n, 'semaine')} de campagne.` : C.over.win ? `${FACTIONS[C.over.win].name} règne sur les Sept Cités après ${plural(n, 'semaine')}.` : 'Vous n’avez plus ni héros ni grande cité.'}</p>`, [['', 'Retour au menu']]).then(() => { running = false; C = null; screen(false); menu(); });
}
function advise() {
  const say = (k, t) => { sel = k; look(k); note = `<b>Conseil.</b> ${t}`; drawConquest(); $('panel').scrollTop = 0; };
  const mine = lords(C, C.me); if (!mine.length) { note = '<b>Conseil.</b> Engagez un héros depuis le bouton Royaume.'; drawConquest(); return; }
  for (const h of mine) if (canRecruit(C, h) && price(h.f, bestRecruits(C, h)) > 60) { lord = h; return say(h.at, `Recrutez d’abord : ${h.name} est dans une grande cité et des troupes l’attendent.`); }
  if (needsHero(C, C.me)) { note = '<b>Conseil.</b> Votre royaume s’étend : engagez un nouveau héros, dans Royaume.'; drawConquest(); $('panel').scrollTop = 0; return; }
  const plans = mine.filter(h => h.mv > 0).map(h => [h, counsel(C, h)]);
  for (const [h, a] of plans) if (a.t === 'attack') { lord = h; return say(a.k, `${h.name} peut prendre ${T(a.k).name}${GREAT.includes(a.k) ? ' : une grande cité, donc plus d’or, des recrues et un pas vers la victoire.' : typeof C.terr[a.k].loot === 'string' ? ' et son trésor.' : ' sans grand risque.'}`); }
  for (const [h, a] of plans) if (a.t === 'go') { lord = h; return say(a.k, { garde: `Une armée adverse menace. Ramenez ${h.name} défendre cette cité.`, recrues: `Ramenez ${h.name} vers une grande cité pour y recruter.`, front: `Rapprochez ${h.name} de la frontière.` }[a.why]); }
  const w = Object.keys(WORKS).find(x => C.fac[C.me].works[x] < WORK_MAX && C.fac[C.me].gold >= workCost(C, C.me, x));
  note = `<b>Conseil.</b> ${w ? `Vous avez assez d’or pour une amélioration : ${WORKS[w][0]}, dans Royaume.` : 'Plus rien d’utile à faire. Terminez la semaine.'}`; drawConquest(); $('panel').scrollTop = 0;
}
$('panel').addEventListener('click', async e => {
  const o = e.target.closest('[data-o]')?.dataset.o; if (!o || running) return; const a = agent(sel);
  if (o === 'attack') attack(a, sel); if (o === 'go') { for (let i = 0; i < 5; i++) sfx('gallop', i * .19); go(C, a, sel); lord = a; note = ''; save(); drawConquest(); }
  if (o === 'recruit') { note = ''; hireTroops(lordAt(C, sel)); } if (o === 'learn') { await levelUp(lordAt(C, sel)); drawConquest(); }
});
$('orders').addEventListener('click', e => { const o = e.target.closest('[data-o]')?.dataset.o; if (running || !o) return; if (o === 'week') endWeek(); if (o === 'realm') realm(); if (o === 'advise') advise(); });

function openConquest(c) {
  C = c; running = false; fires = []; sky = null; note = ''; lord = lords(C, C.me)[0] || null; sel = lord?.at || null; screen(true); view = { x: 500, y: 500, w: innerWidth < 900 ? 430 : 1080 }; drawMap(); setView(); if (sel && innerWidth < 900) look(sel); drawConquest();
}
async function newConquest() {
  const d = $('ask'); let f = 'royaume', lv = 0; if (FACTIONS[store.get('army')] && store.get('army') !== 'neutre') f = store.get('army');
  d.innerHTML = `<h2>La Guerre des Sept Cités</h2><p>Trois puissances se disputent 39 territoires. La première qui tient sept grandes cités, sur les ${GREAT.length} du monde, l’emporte.</p><div class="pick">${PLAYABLE.map(k => `<label><input type="radio" name="cf" value="${k}" ${k === f ? 'checked' : ''}><div class="top" data-f="${k}" style="${colors(k)}">${ART['blason-' + k] ? blason(k) : icon(CREST[k])}</div><div class="txt"><strong>${FACTIONS[k].name}</strong><p>Part de ${T(HOME[k][0]).city}. ${FACTIONS[k].motto}</p></div></label>`).join('')}</div><div class="foot"><fieldset><legend>Difficulté</legend>${LEVELS.map(([n], i) => `<label><input type="radio" name="lv" value="${i}" ${i === lv ? 'checked' : ''}> ${n}</label>`).join('')}</fieldset><button data-v="no">Retour</button><button class="main" data-v="go">Commencer</button></div>`;
  // Opened from the home page: same painted background, no game showing behind; Escape goes back home.
  d.classList.add('first'); d.onclose = () => { d.classList.remove('first'); d.onclose = null; };
  d.oncancel = () => setTimeout(menu); d.onclick = async e => {
    const v = e.target.closest('[data-v]')?.dataset.v; if (!v) return; f = d.querySelector('[name=cf]:checked').value; lv = +d.querySelector('[name=lv]:checked').value; d.close(); if (v === 'no') { menu(); return; }
    openConquest(newCampaign(f, lv, Math.floor(Math.random() * 2 ** 32))); save();
    await ask(`${poster(C.me)}<h2>Votre campagne commence</h2><p>Chaque semaine :</p><ul><li><b>Recrutez</b> avec un héros placé dans une de vos grandes cités, marquées d’un château.</li><li><b>Déplacez</b> vos héros ou attaquez un territoire voisin. Le jeu annonce vos chances.</li><li><b>Terminez la semaine</b> : vos rivaux jouent, puis l’or et les recrues arrivent.</li></ul><p>Le bouton Conseil dit quoi faire si vous hésitez. La partie est enregistrée toute seule.</p>`, [['', 'En avant']]);
  };
  d.showModal();
}
const conquestMenu = () => { const c = saved(); return `<section class="card war"><span class="pic" style="background-image:var(--p-campagne)"></span><div class="txt"><h2>La Guerre des Sept Cités</h2><p>${c ? `Partie en cours : ${FACTIONS[c.me].name}, semaine ${c.turn}. Grandes cités : ${greats(c, c.me).length} sur ${GOAL}.` : 'Levez une armée, déplacez vos héros et prenez sept cités avant vos rivaux.'}</p><div class="learn">${c ? '<button class="main" data-c="load">Continuer</button>' : ''}<button class="${c ? '' : 'main'}" data-c="new">Nouvelle conquête</button></div></div></section>`; };
start(); menu();
