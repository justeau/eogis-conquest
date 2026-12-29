import { ADVICE, FACTIONS, PLAYABLE, SPELLS, TRAITS } from './armies.js';
import { H, LAST_ROUND, NB, W, act, advance, alive, blocked, canShoot, cast, castable, col, count, dist, full, fx, has, newBattle, pathTo, profile, queue, reach, row, spellExp, spellSave, spellTargets, unitAt } from './engine.js';
import { options, per, pickSpell } from './ai.js';
import { LESSONS, lessonSetup } from './lessons.js';
import { CREST, ICONS, MARK, die } from './icons.js';
import { GOAL } from './world.js';
import { MAP } from './map.js';
import { GIANTS, lordFigure, troop } from './figures.js';
import { ART, LOGO, glyph, poster, stand } from './art.js';
import { CRIES, DECOR, FOND, THEME_OF, ground } from './scene.js';
import { calm, makeFx, setCalm } from './fx.js';
import { mood, sfx, volumes, wakeSound } from './audio.js';
import { conquestMenu, newConquest, openConquest, saved } from './campaign.js';
const $ = id => document.getElementById(id), store = { get(k) { try { return localStorage.getItem('eogis-conquest.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('eogis-conquest.' + k, v); } catch { /* private mode */ } } };
// On an upright phone the board is turned a quarter, your side at the bottom, so that the hexes are larger.
const small = matchMedia('(max-width:900px)'), upright = matchMedia('(max-width:900px) and (orientation:portrait)');
const R = 40, HW = R * Math.sqrt(3), PAD = 24, long = () => 2 * PAD + HW * (S.w + .5), wide = () => 2 * PAD + R * (1.5 * S.h + .5);
const lx = i => PAD + HW / 2 + col(i) * HW + (row(i) & 1 ? HW / 2 : 0), ly = i => PAD + R + row(i) * R * 1.5;
const X = i => upright.matches ? ly(i) : lx(i), Y = i => upright.matches ? long() - lx(i) : ly(i);
const hexPath = (i, r = R) => { let s = ''; for (let k = 0; k < 6; k++) { const a = Math.PI / 180 * (60 * k - (upright.matches ? 0 : 90)); s += (k ? 'L' : 'M') + (X(i) + r * Math.cos(a)).toFixed(1) + ' ' + (Y(i) + r * Math.sin(a)).toFixed(1); } return s + 'Z'; };
const icon = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true">${ICONS[k]}</svg>`;
export const blason = f => ART['blason-' + f] ? `<img class="blason" src="${ART['blason-' + f].src}" alt="">` : `<div class="crest" style="${colors(f)}">${icon(CREST[f])}</div>`;
if (ART['titre-barre']) document.querySelector('header h1').innerHTML = `<img class="logo" src="${ART['titre-barre'].src}" alt="EoGIS Conquest">`;
const mini = (k, f) => `<svg class="mini" viewBox="-32 -56 64 64" aria-hidden="true"><ellipse cy="2" rx="27" ry="5" fill="#000" fill-opacity=".25"/>${ART[k] ? stand(ART[k], 54) : troop(k, f, GIANTS.includes(k) ? 1 : 2)}</svg>`;
const plural = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`, about = x => x < .95 ? 'moins d’1' : 'environ ' + Math.round(x);
let S, SH, me = 0, phase = 'idle', busy = false, auto = false, pace = store.get('pace') || 'step', lesson = null, war = null, told = null, coach = '', waiting = null, magic = false, firm = false, gen = 0, spell = null, hover = null, picked = null, armed = null, reachNow = null, dice = '';
const speed = () => +pace || 1;
const colors = f => `--c:${FACTIONS[f].color};--k:${FACTIONS[f].dark}`, fac = u => S.heroes[u.side].f, U = id => S.units.find(u => u.id === id);
const chief = s => S.heroes[s].name || FACTIONS[S.heroes[s].f].hero;
// Large units roll many dice: past thirty, equal dice are counted instead of drawn one by one.
const diceRow = (a, f) => a.length <= 30 ? a.map(v => die(v, f(v))).join('') : [...new Set(a)].map(v => `${die(v, f(v))}<b class="x">×${a.filter(x => x === v).length}</b>`).join('');
const sleep = ms => new Promise(r => setTimeout(r, ms / speed()));

// ---- Board
let FX = null;
const theme = () => war ? THEME_OF[MAP.terr[war.battle.k].group] : { chaos: 'ash', elfes: 'forest', royaume: 'meadow' }[S.heroes[1].f];
function drawBoard() {
  const VW = upright.matches ? wide() : long(), VH = upright.matches ? long() : wide(), th = theme();
  $('board').style.setProperty('--ar', VW / VH);
  $('board').innerHTML = `<div id="stage"><canvas id="ground"></canvas><svg id="field" viewBox="0 0 ${VW.toFixed(0)} ${VH.toFixed(0)}" role="img" aria-label="Champ de bataille"><g class="hl" id="hl"></g><g id="units"></g><g id="fx"></g></svg></div>`;
  // The ground is painted once into a picture: animating above it then costs next to nothing.
  const im = new Image(), cv = $('ground'), q = Math.min(2, (devicePixelRatio || 1) * 1.2, 2400 / Math.max(VW, VH)); cv.width = VW * q; cv.height = VH * q; im.onload = async () => {
    const g = cv.getContext('2d'), bg = ART['fond-' + FOND[th]], cells = [...S.terr.keys()].filter(i => ART[DECOR[S.terr[i]]]).sort((a, b) => Y(a) - Y(b)), xy = cells.map(i => [ART[DECOR[S.terr[i]]], X(i), Y(i)]); await Promise.all([bg, ...xy.map(z => z[0])].filter(Boolean).map(a => a.im.decode().catch(() => {}))); g.scale(q, q);
    if (bg) { g.save(); g.beginPath(); g.roundRect(0, 0, VW, VH, 12); g.clip(); let W = VW, H = VH; if (VH > VW) { g.translate(VW, 0); g.rotate(Math.PI / 2); W = VH; H = VW; } const k = Math.max(W / bg.w, H / bg.h); g.drawImage(bg.im, (W - bg.w * k) / 2, (H - bg.h * k) / 2, bg.w * k, bg.h * k); g.restore(); }
    g.drawImage(im, 0, 0, VW, VH);
    for (const [a, x, y] of xy) { const k = Math.min(80 / a.w, 72 / a.h); g.fillStyle = '#0003'; g.beginPath(); g.ellipse(x + 3, y + 20, 32, 11, 0, 0, 7); g.fill(); g.drawImage(a.im, x - a.w * k / 2, y + 29 - a.h * k, a.w * k, a.h * k); }
  }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ground(S, th, X, Y, hexPath, VW, VH));
  $('units').innerHTML = S.units.map(u => `<g class="unit${has(u, 'fly') ? ' flyer' : ''}" id="u${u.id}" style="${colors(fac(u))}"><g class="body"><ellipse class="shadow" cx="3" cy="15" rx="31" ry="17"/><ellipse class="coin" cy="12" rx="29" ry="16"/><ellipse class="ring" cy="12" rx="26" ry="13.500"/><g class="troop"${u.side ? ' transform="scale(-1 1)"' : ''}><g transform="translate(0 15)">${troop(u.T.k, fac(u), full(u) / u.T.hp)}</g></g><rect class="tag" x="-15" y="18" width="30" height="16" rx="4"/><text y="31"></text><rect class="bar0" x="-15" y="35" width="30" height="3.500" rx="1.700"/><rect class="bar" x="-15" y="35" height="3.500" rx="1.700"/><g class="mk"></g></g></g>`).join('');
  S.units.forEach(u => { place(u, u.pos); paint(u); if (!u.w) tok(u).classList.add('dead'); }); sortUnits();
  FX = makeFx($('stage'), () => { const b = $('stage').getBoundingClientRect(), k = Math.min(b.width / VW, b.height / VH); return { s: k, x: (b.width - VW * k) / 2, y: (b.height - VH * k) / 2, w: VW, h: VH }; });
  FX.sky({ rain: 'rain', snow: 'snow', ash: 'ash', forest: 'leaves', desert: 'dust', meadow: 'pollen' }[th]);
}
// Units lower on the screen are drawn in front.
function sortUnits() { const g = $('units'), want = [...S.units].sort((a, b) => Y(a.pos) - Y(b.pos)).map(tok); if (want.some((t, i) => g.children[i] !== t)) g.append(...want); }
const tok = u => $('u' + u.id);
function place(u, i) { tok(u).style.transform = `translate(${X(i)}px,${Y(i)}px)`; }
function paint(u, n = count(u), w = u.w) {
  const t = tok(u); t.querySelector('text').textContent = n; t.querySelector('.bar').setAttribute('width', (30 * w / full(u)).toFixed(1));
  const sp = t.querySelectorAll('.spot'), up = w > 0 ? Math.max(1, Math.ceil(sp.length * w / full(u))) : 0; sp.forEach((x, i) => x.classList.toggle('down', i >= up));
  const m = []; if (u.flee) m.push('flee'); if (u.def) m.push('def');
  for (const f of u.fx) m.push(f.v.root ? 'root' : (f.v.hit || 1) < 0 ? 'down' : 'up');
  t.querySelector('.mk').innerHTML = m.map((k, i) => `<g transform="translate(${23 - i * 18} -24)"><circle r="8.500"/>${MARK[k]}</g>`).join('');
  t.classList.toggle('done', u.done && phase === 'play');
}
function float(i, txt, good) { const t = document.createElementNS('http://www.w3.org/2000/svg', 'g'); t.setAttribute('transform', `translate(${X(i)} ${Y(i) - 18})`); t.innerHTML = `<text class="float${good ? ' good' : ''}">${txt}</text>`; $('fx').append(t); setTimeout(() => t.remove(), 1150); }

// ---- Panels
function log(t, cls = '') { const l = document.createElement('li'); l.className = cls; l.textContent = t; $('log').prepend(l); }
function panels() {
  S.heroes.forEach((h, s) => { const F = FACTIONS[h.f]; $('h' + s).innerHTML = `${blason(h.f)}<div><strong>${chief(s)}</strong><small class="t">${h.name ? '' : F.title + ', '}${F.short}</small>${h.max ? `<small class="mana">${glyph('icone-magie', 'points de magie')} ${h.mana}/${h.max}</small>` : ''}</div>`; });
  $('round').textContent = phase === 'deploy' ? 'Déploiement' : `Tour ${Math.min(S.round, LAST_ROUND)} sur ${LAST_ROUND}`;
  $('coach').hidden = !lesson; if (lesson) $('coach').innerHTML = `<b>${LESSONS.indexOf(lesson) + 1}. ${lesson.name}</b> ${coach || lesson.intro}`;
  $('queue').innerHTML = (phase === 'play' ? queue(S) : []).map(u => `<li style="${colors(fac(u))}" title="${u.T.name}">${icon(u.T.k)}</li>`).join('');
  card(); actions();
}
const advice = k => `<p class="adv"><b>${ADVICE[k][0]}.</b> Fort contre ${ADVICE[k][1]} Faible contre ${ADVICE[k][2]}</p>`;
function card() {
  const u = (hover != null && unitAt(S, hover)) || (picked != null && U(picked)) || S.cur; if (!u) { $('card').innerHTML = ''; return; }
  const T = u.T, r = T.r, eff = [...u.fx.map(f => SPELLS[f.k].name), ...(u.def ? ['En défense (+1 en sauvegarde)'] : []), ...(u.flee ? ['En fuite'] : [])];
  $('card').innerHTML = `<div class="portrait">${mini(T.k, fac(u))}</div><h3>${T.name}</h3><p class="who">${u.side === me ? 'Votre armée' : 'Armée adverse'}, ${T.n === 1 ? 'créature seule' : `${count(u)} sur ${T.n}`}</p>${advice(T.k)}<dl><dt>Points de vie</dt><dd>${u.w}/${full(u)}</dd><dt>Corps à corps</dt><dd>${T.a} att. à ${T.hit}+</dd>${T.ap || T.dmg > 1 ? `<dt>Perforation, dégâts</dt><dd>−${T.ap}, ${T.dmg}</dd>` : ''}${r ? `<dt>Tir, portée ${r.rng}</dt><dd>${r.a} tir à ${r.hit}+${r.ap ? `, −${r.ap}` : ''}</dd>` : ''}<dt>Sauvegarde</dt><dd>${T.save}+</dd><dt>Mouvement</dt><dd>${T.mv}</dd><dt>Initiative</dt><dd>${T.init}</dd><dt>Moral</dt><dd>${T.ld}</dd></dl>${T.tr.map(t => `<p><b>${TRAITS[t][0]}.</b> ${TRAITS[t][1]}</p>`).join('')}${eff.length ? `<p><b>En cours :</b> ${eff.join(', ')}</p>` : ''}`;
}
const mine = () => phase === 'play' && !busy && !auto && S.cur?.side === me;
function actions() {
  const el = $('actions');
  if (phase === 'deploy') { el.innerHTML = '<button class="main" data-a="go">Commencer la bataille</button>'; return; }
  if (phase !== 'play') { el.innerHTML = ''; return; }
  if (waiting) { el.innerHTML = '<button class="main wide" data-a="next">Continuer</button>'; return; }
  if (firm && armed) { el.innerHTML = '<button class="main wide" data-a="ok">Confirmer</button><button data-a="cancel">Annuler</button>'; return; }
  const h = S.heroes[me], fold = small.matches && !magic, can = mine() ? '' : 'disabled';
  const spells = !h.max ? '' : fold ? `<button data-a="magic" ${mine() && !h.cast ? '' : 'disabled'}>${glyph('icone-magie', 'Magie')}Magie<b>${h.mana}</b></button>` : (small.matches ? '<button data-a="fold" aria-label="Fermer la magie">✕</button>' : '') + FACTIONS[S.heroes[me].f].spells.map(k => `<button class="spell" data-s="${k}" title="${SPELLS[k].text}" aria-pressed="${spell === k}" ${mine() && castable(S, me, k) && spellTargets(S, me, k).length ? '' : 'disabled'}>${SPELLS[k].name}<b>${SPELLS[k].mana}</b></button>`).join('');
  el.innerHTML = spells + (small.matches && magic && h.max ? '' : `<span class="gap"></span><button data-a="advise" title="Propose une action et l’explique" ${can}>Conseil</button><button data-a="wait" title="Agir plus tard dans le tour (W)" ${mine() && !S.cur.wait ? '' : 'disabled'}>Attendre</button><button data-a="defend" title="Rester sur place, +1 en sauvegarde (D)" ${can}>Défendre</button>`);
}
function tray(html) { $('tray').innerHTML = html; }

// ---- What the pointer proposes
function plan(i, px, py) {
  if (i == null || !mine()) return null;
  const u = S.cur, t = unitAt(S, i);
  if (spell) return t && spellTargets(S, me, spell).includes(t) ? { t: 'cast', k: spell, target: t.id } : null;
  if (t && t.side !== me) {
    if (canShoot(S, u)) { if (dist(u.pos, i) <= u.T.r.rng) return { t: 'shoot', target: t.id }; }
    const from = NB[i].filter(n => reachNow.has(n)).sort((a, b) => Math.hypot(X(a) - px, Y(a) - py) - Math.hypot(X(b) - px, Y(b) - py))[0];
    return from == null ? null : { t: 'attack', from, target: t.id };
  }
  return !t && reachNow.has(i) ? { t: 'move', to: i } : null;
}
function forecast(A) {
  const u = S.cur, d = A.target != null && U(A.target), loss = (x, e) => e >= x.w ? 'destruction probable' : x.T.hp > 1 ? about(Math.min(x.w, e)) + ' point(s) de vie sur ' + x.w : about(Math.min(x.w, e)) + ' perte(s) sur ' + count(x);
  if (A.t === 'cast') { const s = SPELLS[A.k]; return `<p><b>${s.name}</b> sur ${d.T.name}${s.dice ? ` : ${loss(d, spellExp(d, s))}, sauvegarde ${sv(spellSave(d, s))}` : ''}</p><p class="sub">${s.text}</p>`; }
  if (A.t === 'move') return `<p><b>Déplacer</b> ${u.T.name}</p><p class="sub">${{ wood: 'Forêt : les tirs vous touchent moins bien.', hill: 'Colline : vous toucherez plus facilement une cible plus basse.' }[S.terr[A.to]] || 'Se déplacer termine l’action de cette unité.'}</p>`;
  const steps = A.t === 'attack' ? pathTo(reachNow, A.from).length - 1 : 0, p = profile(S, u, d, A.t === 'shoot' ? { ranged: true } : { from: A.from, steps });
  let back = '', cost = 0;
  if (A.t === 'attack') {
    const pike = has(d, 'pikes') && has(u, 'charge') && steps >= 3 && !d.flee && d.retal > 0, left = Math.max(0, d.w - p.exp);
    if (d.flee || !d.retal) back = 'Pas de riposte.'; else { const q = profile(S, d, u, { retal: true, count: pike ? count(d) : Math.ceil(left / d.T.hp) }); cost = Math.min(u.w, q.exp) * per(u); back = pike ? `Les piques frappent d’abord : ${loss(u, q.exp)}.` : left ? `Riposte : ${loss(u, q.exp)}.` : ''; }
  }
  return `<p><b>${A.t === 'shoot' ? 'Tirer sur' : 'Attaquer'} ${d.T.name}</b> : ${loss(d, p.exp)}. ${back} ${verdict(Math.min(d.w, p.exp) * per(d), cost)}</p><p class="sub">${plural(p.n, 'dé')}, touche sur ${p.hit}+, sauvegarde ${sv(p.save)}${p.why.length ? ` (${p.why.join(', ')})` : ''}</p>`;
}
const verdict = (g, c) => g < 6 && g > c ? '<em>Peu d’effet</em>' : g > c * 1.5 ? '<em class="yes">Bon échange</em>' : g < c * .8 ? '<em class="bad">Mauvais échange</em>' : '<em>Échange équilibré</em>';
// Says in plain words why the computer would do this.
function reason(A) {
  const u = S.cur, d = A.target != null && U(A.target);
  if (A.t === 'cast') return 'c’est le sort le plus utile en ce moment.';
  if (A.t === 'defend') return 'rien de bon à portée. Tenez la position et laissez venir l’ennemi.';
  if (A.t === 'move') return S.terr[A.to] === 'hill' ? 'la colline aide à toucher les cibles plus basses.' : Math.min(...alive(S, 1 - me).map(e => dist(e.pos, A.to))) < Math.min(...alive(S, 1 - me).map(e => dist(e.pos, u.pos))) ? 'rien de bon à attaquer maintenant. Rapprochez-vous sans trop vous exposer.' : 'cette case est moins exposée aux attaques adverses.';
  if (A.t === 'shoot') return 'un tir ne reçoit jamais de riposte, et cette cible est la plus rentable.';
  const steps = pathTo(reachNow, A.from).length - 1, p = profile(S, u, d, { from: A.from, steps });
  return p.exp >= d.w ? 'vous pouvez détruire cette unité d’un coup.' : d.flee ? 'elle est en fuite et ne ripostera pas.' : p.charge ? 'vous avez l’élan pour charger.' : p.why.includes('tenaille') ? 'elle est déjà au contact d’une autre de vos unités, donc plus facile à toucher.' : !d.retal ? 'elle a déjà riposté ce tour-ci.' : d.T.r ? 'au contact, ces tireurs ne pourront plus tirer.' : 'c’est l’attaque la plus rentable à votre portée.';
}
const sv = s => s > 6 ? 'impossible' : 'sur ' + s + '+';
const same = (a, b) => a && b && a.t === b.t && a.to === b.to && a.from === b.from && a.target === b.target && a.k === b.k;
function show(A) {
  const p = [], add = (i, c, r = R - 2) => p.push(`<path class="${c}" d="${hexPath(i, r)}"/>`);
  if (phase === 'deploy') { for (let i = 0; i < W * H; i++) if (zone(i)) add(i, 'can'); if (picked != null) { add(U(picked).pos, 'cur'); add(U(picked).pos, 'cur2'); } }
  if (S.cur && phase === 'play') { add(S.cur.pos, 'cur'); add(S.cur.pos, 'cur2'); }
  if (mine()) {
    if (spell) for (const u of spellTargets(S, me, spell)) add(u.pos, 'foe', R - 4);
    else {
      for (const i of reachNow.keys()) if (i !== S.cur.pos) add(i, 'can');
      for (const e of alive(S, 1 - me)) if (canShoot(S, S.cur) ? dist(S.cur.pos, e.pos) <= S.cur.T.r.rng || NB[e.pos].some(n => reachNow.has(n)) : NB[e.pos].some(n => reachNow.has(n))) add(e.pos, 'foe', R - 4);
    }
    if (A) {
      if (A.target != null) { add(U(A.target).pos, 'aim', R - 4); if (A.t === 'cast' && SPELLS[A.k].blast) NB[U(A.target).pos].forEach(n => add(n, 'go')); }
      const to = A.to ?? A.from; if (to != null) { add(to, 'go'); const w = pathTo(reachNow, to); if (w.length > 1) p.push(`<path class="way" d="M${w.map(i => X(i) + ' ' + Y(i)).join('L')}"/>`); }
      tray(forecast(A));
    } else if (firm) firm = false;
    if (A) { /* forecast shown */ } else if (spell) tray(`<p><b>${SPELLS[spell].name}</b> : choisissez ${SPELLS[spell].on === 'ally' ? 'une unité alliée' : 'une cible'}.</p><p class="sub">${SPELLS[spell].text} Échap pour annuler.</p>`);
    else tray(`<p><b>À vous de jouer : ${S.cur.T.name}</b></p><p class="sub">Fort contre ${ADVICE[S.cur.T.k][1]} Faible contre ${ADVICE[S.cur.T.k][2]}</p>`);
  }
  $('hl').innerHTML = p.join('');
}
const zone = i => col(i) <= 1 && !blocked(S, i);

// ---- Playing back what the rules decided
async function play(E) {
  const g = gen, stop = () => g !== gen; busy = true; firm = magic = false; actions(); show();
  for (const e of E) {
    const u = e.u != null ? U(e.u) : null;
    if (e.e === 'round') { log('Tour ' + e.n, 'rd'); S.units.forEach(x => x.w > 0 && paint(x, tok(x).querySelector('text').textContent)); }
    else if (e.e === 'move' || e.e === 'flee') {
      $('hl').innerHTML = ''; dice = ''; tray(`<p><b>${u.T.name}</b> : ${e.e === 'flee' ? 'l’unité prend la fuite' : 'déplacement'}</p>`); tok(u).classList.add('walk'); tok(u).style.setProperty('--step', (pace === 'step' ? 190 : 130 / speed()) + 'ms'); if (e.e === 'flee') { log(`${u.T.name} : l’unité prend la fuite !`); float(e.path[0], 'Fuite !'); }
      for (const i of e.path.slice(1)) { const [px, py] = spot(u); sfx(has(u, 'fly') ? 'wings' : MOUNTED.includes(u.T.k) ? 'gallop' : 'steps'); if (!has(u, 'fly')) dust(px, py, MOUNTED.includes(u.T.k) ? 6 : 3); place(u, i); await sleep(pace === 'step' ? 190 : 130); if (stop()) return; }
      tok(u).classList.remove('walk'); paintAs(u);
    }
    else if (e.e === 'strike') {
      const a = e.a != null ? U(e.a) : null, d = U(e.d), nameA = a ? a.T.name : SPELLS[e.spell].name;
      dice = `<p><b>${nameA}</b> ${e.retal ? (e.first ? 'frappent d’abord' : 'en riposte') : 'contre'} ${e.retal ? 'contre ' : ''}${d.T.name} : ${e.lost ? (e.killed ? plural(e.killed, 'perte') : plural(e.lost, 'point') + ' de vie en moins') : 'aucun dégât'}</p><div class="dice"><span>Touche sur ${e.hit}+</span>${diceRow([...e.dice].sort((x, y) => y - x), v => v >= e.hit ? '' : 'no')}</div>${e.hits ? `<div class="dice"><span>Sauvegarde ${sv(e.save)}</span>${diceRow([...e.saves].sort((x, y) => x - y), v => v < e.save ? 'hurt' : 'no')}</div>` : ''}<p class="sub">${plural(e.dice.length, 'dé')}, ${plural(e.hits, 'touche')}, ${plural(e.hits - e.fails, 'touche')} parée${e.hits - e.fails > 1 ? 's' : ''}</p>`;
      tray(dice); sfx('dice'); await sleep(a ? 430 : 260); if (stop()) return; if (a) { await blow(e, a, d); if (stop()) return; } else if (e.lost) { sfx('thud'); sfx('hurt-' + voiceOf(d), .1, 2); FX.burst(...spot(d), { n: 16, kind: 'chip', color: ['#ffb347', '#a01c16', '#d8d2c4'], v: 140, life: .6, size: 3, grav: 400, up: 1, cone: 2.4 }); }
      if (e.lost) flash(tok(d), 'hit'); float(shown(d), e.lost ? '−' + (e.killed || e.lost + ' PV') : 'Paré'); paintAs(d, e.left, e.w);
      log(`${nameA}${e.retal ? ' (riposte)' : ''} contre ${d.T.name} : ${e.killed ? plural(e.killed, 'perte') : e.lost ? '−' + e.lost + ' PV' : 'sans effet'}`); await hold(950); if (stop()) return;
    }
    else if (e.e === 'die' || e.e === 'gone') { log(`${u.T.name} : ${e.e === 'die' ? 'unité détruite' : 'l’unité quitte le champ de bataille'}`); sfx(e.e === 'die' ? 'die-' + voiceOf(u) : 'panic'); FX.burst(...spot(u), { n: 26, color: ['#8a8378', '#c9c1b0', '#5a534a'], v: 60, life: 1, size: 9, grow: 1, alpha: .5, w: 40 }); tok(u).classList.add('dead'); await sleep(450); }
    else if (e.e === 'morale') { log(`${u.T.name} : ${e.rally ? 'ralliement' : 'moral'} ${e.r[0] + e.r[1]} contre ${e.ld}, ${e.ok ? (e.rally ? 'l’unité se reprend' : 'tient bon') : 'échec'}`); if (e.ok) { if (e.rally) sfx('rally'); float(shown(u), e.rally ? 'Ralliés' : 'Tient bon', true); paintAs(u); await sleep(500); } else { sfx('panic'); tray(`<p><b>${u.T.name}</b> : ${e.rally ? 'l’unité n’arrive pas à se reprendre' : 'l’unité panique et s’enfuit'}</p><p class="sub">Trop de pertes d’un coup. Deux dés donnent ${e.r[0] + e.r[1]}, il fallait ${e.ld} ou moins.</p>`); await hold(600); if (stop()) return; } }
    else if (e.e === 'heal') { FX.burst(...spot(u), { n: 12, up: 1, cone: .8, color: ['#aaffc4', '#5fdc8c'], v: 80, life: .9, size: 3, w: 36 }); float(shown(u), '+' + e.v + ' PV', true); paintAs(u, e.left, e.w); await sleep(400); }
    else if (e.e === 'cast') { log(`${chief(e.side)} lance ${SPELLS[e.k].name} sur ${u.T.name}`); dice = `<p><b>${chief(e.side)}</b> lance <b>${SPELLS[e.k].name}</b> sur ${u.T.name}</p><p class="sub">${SPELLS[e.k].text}</p>`; tray(dice); await magicShow(e.k, u, e.side); if (stop()) return; if (!SPELLS[e.k].dice) { float(shown(u), SPELLS[e.k].name, SPELLS[e.k].on === 'ally'); paintAs(u); if (e.side !== me) { await hold(800); if (stop()) return; continue; } } await sleep(800); }
    else if (e.e === 'defend') { float(shown(u), 'Défense', true); paintAs(u); await sleep(250); }
    else if (e.e === 'wait') { float(shown(u), 'Attend', true); await sleep(250); }
    if (stop()) return;
  }
  // The rules are already at the end of these events: bring every token in line with them.
  S.units.forEach(u => { if (u.w > 0) { place(u, u.pos); paint(u); } else tok(u).classList.add('dead'); });
  sortUnits(); busy = false; next();
}
const shown = u => { const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px/.exec(tok(u).style.transform), x = +m[1], y = +m[2]; let b = 0, s = 1e9; for (let i = 0; i < W * H; i++) { const k = Math.hypot(X(i) - x, Y(i) - y); if (k < s) { s = k; b = i; } } return b; };
function paintAs(u, n, w) { const t = tok(u); paint(u, n ?? t.querySelector('text').textContent, w ?? +t.querySelector('.bar').getAttribute('width') / 30 * full(u)); }
function flash(t, c) { t.classList.remove(c); t.getBoundingClientRect(); t.classList.add(c); setTimeout(() => t.classList.remove(c), 340); }

// In step mode, waits for a tap so that every result can be read.
function hold(ms) { return pace === 'step' && !auto ? new Promise(r => { waiting = () => { waiting = null; actions(); r(); }; actions(); }) : sleep(ms); }
async function next() {
  if (S.over) { phase = 'end'; panels(); show(); finish(); return; }
  spell = armed = null; firm = magic = false; reachNow = reach(S, S.cur);
  if (lesson && S.cur.side === me) { const h = lesson.hints.find((x, i) => !told.has(i) && x[0](S)); if (h) { told.add(lesson.hints.indexOf(h)); coach = h[1]; } }
  panels(); show();
  if (S.cur.side === me && !auto) { sfx('myturn'); return; }
  const g = gen; busy = true; actions(); await sleep(350); if (g !== gen) return;
  if (S.cur.side === me && !auto) { busy = false; next(); return; }
  const s = pickSpell(S); play(s ? cast(S, S.cur.side, s.k, s.id) : act(S, options(S)[0].A));
}
// ---- Staging
const WEAPON = { miliciens: 'spear', chasseurs: 'dagger', mercenaires: 'axe', cavaliers: 'sword', ours: 'claws', troll: 'mace', vouivre: 'claws', cyclope: 'mace', piquiers: 'spear', arbaletriers: 'dagger', gardes: 'sword', chevaliers: 'spear', griffons: 'claws', maraudeurs: 'axe', cracheurs: 'dagger', molosses: 'bite', maudits: 'mace', demon: 'mace', lanciers: 'spear', archers: 'dagger', danselames: 'sword', cerfs: 'spear', ancien: 'branches' };
const VOICE = { cavaliers: 'horse', ours: 'bear', troll: 'troll', vouivre: 'wyvern', cyclope: 'troll', chevaliers: 'horse', cerfs: 'horse', griffons: 'griffin', molosses: 'hound', demon: 'demon', ancien: 'tree' }, voiceOf = u => VOICE[u.T.k] || { royaume: 'man', chaos: 'brute', elfes: 'elf' }[fac(u)] || 'man';
const MOUNTED = ['chevaliers', 'cerfs', 'molosses', 'cavaliers'];
const spot = u => { const i = shown(u); return [X(i), Y(i)]; };
function shake(big) { if (calm) return; const b = $('stage'); b.classList.remove('shake', 'quake'); b.getBoundingClientRect(); b.classList.add(big ? 'quake' : 'shake'); setTimeout(() => b.classList.remove('shake', 'quake'), 420); navigator.vibrate?.(big ? 45 : 18); }
const DUST = { snow: ['#ffffff', '#dfe9ee'], ash: ['#6a655c', '#8d877c'], desert: ['#e9d4a0', '#cdae72'] };
const dust = (x, y, n = 5) => FX.burst(x, y + 16, { n, color: DUST[theme()] || ['#cdbf8a', '#a99a68'], v: 34, life: .6, size: 5, up: 1, cone: 3, grow: 1, alpha: .55, w: 26 });
async function blow(e, a, d) { // one attack, from the swing to the impact
  const [x, y] = spot(a), [x2, y2] = spot(d), t = tok(a), giant = GIANTS.includes(a.T.k), heavy = giant || e.killed >= 6 || e.why.includes('charge');
  if (e.ranged) { t.classList.add('swing'); const f = a.T.k === 'cracheurs'; sfx(f ? 'fire' : a.T.k === 'arbaletriers' ? 'bolt' : 'arrow', 0, f ? 1 : count(a) > 6 ? 4 : 2); await sleep(FX.volley(x, y, x2, y2, Math.min(14, Math.max(4, count(a))), { fire: f })); t.classList.remove('swing'); }
  else { t.style.setProperty('--dx', (x2 - x) * .46 + 'px'); t.style.setProperty('--dy', (y2 - y) * .46 + 'px'); t.classList.add('lunge', 'swing'); if (giant) sfx({ ancien: 'branches', vouivre: 'screech' }[a.T.k] || 'roar'); else if (a.T.k === 'griffons') sfx('screech'); else if (a.T.k === 'ours') sfx('hurt-bear'); dust(x, y, e.why.includes('charge') ? 14 : 5); await sleep(210); }
  const mx = e.ranged ? x2 : (x + 2 * x2) / 3, my = (e.ranged ? y2 : (y + 2 * y2) / 3) - 12;
  if (!e.ranged) sfx(WEAPON[a.T.k] || 'sword', 0, giant ? 1 : count(a) > 5 ? 3 : 2); if (e.lost) { sfx('thud', .05); sfx('hurt-' + voiceOf(d), .12, e.killed > 5 ? 2 : 1); } else sfx('parry');
  FX.burst(mx, my, { n: e.lost ? 18 : 9, kind: 'spark', color: ['#fff6cf', '#ffd25a', '#ffffff'], v: 230, life: .32, size: 2, drag: 3 });
  if (e.lost) FX.burst(x2, y2 - 8, { n: Math.min(24, 5 + e.killed * 2), kind: 'chip', color: d.T.k === 'ancien' ? ['#6a4a2b', '#6f9f48'] : [FACTIONS[fac(d)].color, '#a01c16', '#d8d2c4'], v: 150, life: .75, size: 3.2, grav: 420, up: 1, cone: 2.6 });
  if (heavy && e.lost) shake(giant || e.killed >= 10); setTimeout(() => t.classList.remove('lunge', 'swing'), 260 / speed());
}
async function magicShow(k, u, side) {
  const [x, y] = spot(u), up = o => FX.burst(x, y + 6, { n: 26, up: 1, cone: .7, v: 95, life: 1.1, size: 3, w: 44, spread: .5, ...o });
  if (k === 'benediction') { sfx('bless'); FX.add({ kind: 'beam', x, y: y + 16, color: '#ffd76a', size: 34, life: .9 }); up({ kind: 'star', color: ['#fff3b8', '#ffd24a'], size: 5 }); }
  if (k === 'soin') { sfx('heal'); FX.add({ kind: 'ring', x, y: y + 12, r: 46, color: '#8dffb0', size: 6, life: .8 }); up({ color: ['#aaffc4', '#e8ffe9', '#5fdc8c'] }); }
  if (k === 'lumiere') { sfx('light'); FX.add({ kind: 'beam', x, y: y + 16, color: '#bfe6ff', size: 24, life: .55 }); await sleep(260); sfx('boom'); shake(); FX.burst(x, y, { n: 30, kind: 'spark', color: ['#ffffff', '#bfe6ff'], v: 320, life: .4, size: 2.6, drag: 3 }); }
  if (k === 'rage') { sfx('rage'); FX.add({ kind: 'ring', x, y: y + 12, r: 50, color: '#ff4a2e', size: 8, life: .7 }); up({ color: ['#ff4a2e', '#ff9a4a', '#a3140f'], v: 130 }); shake(); }
  if (k === 'malediction') { sfx('curse'); FX.burst(x, y - 6, { n: 26, color: ['#4b1f66', '#7a3a9a', '#1f1230'], v: 40, life: 1.3, size: 10, grow: .8, alpha: .5, w: 50, spread: .4 }); }
  if (k === 'brasier') { sfx('fire'); const w = +$('field').viewBox.baseVal.width; await sleep(FX.volley(side ? w : 0, -20, x, y, 5, { fire: true }) * .9); sfx('boom'); shake(1); FX.add({ kind: 'ring', x, y, r: 95, color: '#ffb347', size: 12, life: .6 }); FX.burst(x, y, { n: 60, color: ['#ff6a1f', '#ffb347', '#ffe58a', '#5a2a1a'], v: 190, life: .9, size: 8, drag: 2, grav: -60 }); }
  if (k === 'ecorce') { sfx('thorns'); sfx('bless', .15); FX.add({ kind: 'ring', x, y: y + 12, r: 44, color: '#8fc46a', size: 7, life: .8 }); up({ kind: 'chip', color: ['#6b4729', '#7cc06a', '#4f9a4a'], size: 4 }); }
  if (k === 'ronces') { sfx('thorns'); for (let i = 0; i < 9; i++) FX.add({ kind: 'vine', x: x - 26 + i * 6.5, y: y + 20, vx: (i % 2 ? 1 : -1) * (6 + i), color: i % 3 ? '#3f6b2f' : '#6b8f3a', life: 1.3, wait: i * .05 }); }
  if (k === 'fleches') { sfx('stars'); for (let i = 0; i < 22; i++) FX.add({ kind: 'spark', x: x - 150 + (i * 53) % 90, y: y - 330 - (i * 37) % 80, vx: 330, vy: 860, color: i % 2 ? '#e9fff2' : '#ffe9a0', size: 3, life: .38, wait: i * .025 }); await sleep(620); sfx('thud'); FX.burst(x, y, { n: 26, kind: 'star', color: ['#e9fff2', '#ffe9a0'], v: 130, life: .7, size: 6 }); }
}
// The two heroes face each other before the first blow.
function versus() {
  tray(`<p><b>${chief(0)}</b> contre <b>${chief(1)}</b></p><p class="sub">Touchez l’écran pour passer.</p>`);
  const g = gen, el = document.createElement('div'), say = f => CRIES[f][Math.floor(Math.random() * 3)]; el.id = 'versus';
  el.innerHTML = [0, 1].map(s => { const f = S.heroes[s].f; return `<div style="${colors(f)}"><svg viewBox="-34 -66 72 70" aria-hidden="true">${lordFigure(f)}</svg><strong>${chief(s)}</strong><q>${say(f)}</q></div>`; }).join('<b>contre</b>');
  $('stage').append(el); sfx('warhorn'); return new Promise(r => { const end = () => { el.remove(); r(g === gen); }; el.onclick = e => { e.stopPropagation(); end(); }; setTimeout(end, 2600 / Math.min(2, speed())); });
}
function doIt(A) { armed = null; firm = magic = false; dice = ''; hover = null; play(A.t === 'cast' ? cast(S, me, A.k, A.target) : act(S, A)); }

// ---- Pointer and keyboard
function locate(ev) {
  const svg = $('field'), p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse()); let b = null, s = R * R;
  for (let i = 0; i < W * H; i++) if (S.terr[i] !== 'void') { const k = (X(i) - p.x) ** 2 + (Y(i) - p.y) ** 2; if (k < s) { s = k; b = i; } } return [b, p.x, p.y];
}
$('board').addEventListener('pointermove', ev => { if (!S || ev.pointerType === 'touch') return; const [i, x, y] = locate(ev), A = plan(i, x, y); if (i !== hover) { hover = i; card(); } if (!waiting && !firm && (!same(A, armed) || !A !== !armed)) { armed = A; show(A); } $('board').style.cursor = A || (phase === 'deploy' && i != null && zone(i)) ? 'pointer' : 'default'; });
$('board').addEventListener('pointerleave', ev => { if (!S || ev.pointerType === 'touch') return; hover = null; if (armed && !firm) { armed = null; show(); } card(); });
$('board').addEventListener('click', ev => {
  if (!S) return; if (waiting) { waiting(); return; } const [i, x, y] = locate(ev); if (i == null) return;
  if (phase === 'deploy') {
    const t = unitAt(S, i);
    if (picked == null) { if (t?.side === me) picked = t.id; } else if (zone(i)) { const u = U(picked); if (t && t !== u) { t.pos = u.pos; place(t, t.pos); } u.pos = i; place(u, i); picked = null; } else picked = null;
    card(); show(); return;
  }
  const A = plan(i, x, y); hover = i; card();
  // On a touch screen the first tap shows the forecast, the second one confirms.
  if (ev.pointerType === 'touch' && A && !same(A, armed)) { armed = A; firm = true; show(A); actions(); return; }
  if (A) { doIt(A); return; }
  armed = null; firm = false; actions(); show(); const t = unitAt(S, i);
  if (t && t !== S.cur && !busy) tray(`<p><b>${t.T.name}</b>${t.side === me ? '' : mine() && !spell ? ', hors de portée' : ''}</p><p class="sub">Fort contre ${ADVICE[t.T.k][1]} Faible contre ${ADVICE[t.T.k][2]}</p>`);
});
$('actions').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'next') waiting?.();
  else if (a === 'ok') { if (armed) doIt(armed); }
  else if (a === 'cancel') { armed = spell = null; firm = false; actions(); show(); }
  else if (a === 'magic' || a === 'fold') { magic = a === 'magic'; spell = armed = null; actions(); show(); }
  else if (a === 'advise') { const s = pickSpell(S), A = s ? { t: 'cast', k: s.k, target: s.id } : options(S)[0].A; spell = null; armed = A; firm = true; show(A.t === 'defend' ? null : A); firm = true; armed = A; $('tray').insertAdjacentHTML(A.t === 'defend' ? 'afterbegin' : 'beforeend', `<p class="tip"><b>${A.t === 'defend' ? 'Conseil, défendre' : 'Conseil'}</b> : ${reason(A)}</p>`); actions(); }
  else if (b.dataset.s) { spell = spell === b.dataset.s ? null : b.dataset.s; armed = null; firm = false; actions(); show(); }
  else if (b.dataset.a === 'go') { phase = 'play'; picked = null; versus().then(ok => ok && play(advance(S))); busy = true; panels(); show(); }
  else if (mine()) doIt({ t: b.dataset.a });
});
addEventListener('keydown', ev => {
  if (document.body.classList.contains('conquest') || document.querySelector('dialog[open]') || ev.ctrlKey || ev.metaKey || ev.altKey || !S) return;
  const k = ev.key.toLowerCase();
  if (waiting && (k === 'enter' || k === ' ')) { ev.preventDefault(); waiting(); return; }
  if (k === 'escape' && (spell || firm)) { spell = armed = null; firm = false; actions(); show(); }
  if (mine() && k === 'w' && !S.cur.wait) doIt({ t: 'wait' });
  if (mine() && k === 'd') doIt({ t: 'defend' });
});
const setPace = v => { pace = v; store.set('pace', pace); label(); if (pace !== 'step') waiting?.(); }; $('b-speed').onclick = () => setPace({ step: '1', 1: '2', 2: '4', 4: 'step' }[pace]);
const label = () => { $('b-speed').textContent = { step: 'Pas à pas', 1: 'Normal', 2: 'Rapide', 4: 'Très rapide' }[pace]; }; label();
$('b-auto').onclick = () => { auto = !auto; $('b-auto').setAttribute('aria-pressed', auto); if (auto) waiting?.(); if (S && phase === 'play' && !busy) next(); };
// ---- Sound and effects
volumes(+(store.get('music') ?? .5), +(store.get('sound') ?? .7)); setCalm(store.get('calm') == null ? calm : store.get('calm') === '1');
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wakeSound, { capture: true });
addEventListener('click', e => { if (e.target.closest('button,label')) sfx('click'); }, { capture: true });
// ---- Settings: one screen, reached from the header and from the home page. Every change applies and is kept at once.
const night = matchMedia('(prefers-color-scheme:dark)'), theming = () => { const t = store.get('theme') || 'auto'; document.documentElement.dataset.theme = t === 'auto' ? (night.matches ? 'dark' : 'light') : t; };
night.addEventListener('change', theming); theming();
const choice = (name, title, now, list) => `<fieldset class="seg"><legend>${title}</legend><div>${list.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" ${v === now ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
const PACES = {
  step: ['Pas à pas', 'Le combat s’arrête après chaque attaque. Vous lisez le résultat, puis vous touchez l’écran pour continuer. Idéal pour apprendre.'],
  1: ['Normal', 'Le combat s’enchaîne tout seul, sans rien toucher. Chaque résultat reste affiché environ une seconde.'],
  2: ['Rapide', 'Le combat s’enchaîne tout seul, deux fois plus vite que Normal.'],
  4: ['Très rapide', 'Le combat s’enchaîne tout seul, quatre fois plus vite que Normal. Les résultats défilent : relisez-les dans le journal.'],
};
const CALMS = ['Toutes les animations : météo, nuages, étincelles, tremblements.', 'Moins d’animations : moins de batterie, et plus fluide sur un appareil lent.'];
const themed = () => { const t = store.get('theme') || 'auto'; return t === 'auto' ? `Suit votre appareil, qui demande en ce moment un affichage ${night.matches ? 'sombre' : 'clair'}.` : `Toujours ${t === 'dark' ? 'sombre' : 'clair'}, quel que soit votre appareil.`; };
function prefs() {
  const d = $('prefs'), [m, f] = volumes(), pc = v => v ? Math.round(v * 100) + ' %' : 'Coupé';
  d.innerHTML = `<h2>Réglages</h2>
  ${choice('lang', 'Langue / Language', LANG, [['fr', 'Français'], ['en', 'English']])}<p class="sub">Changer de langue relance le jeu. Une bataille en cours serait à recommencer.</p>
  <h3>Son</h3><label class="slide"><span>Musique</span><input type="range" id="v-m" min="0" max="1" step=".05" value="${m}"><output>${pc(m)}</output></label><label class="slide"><span>Bruitages</span><input type="range" id="v-f" min="0" max="1" step=".05" value="${f}"><output>${pc(f)}</output></label>
  <h3>Affichage</h3>${choice('theme', 'Thème', store.get('theme') || 'auto', [['auto', 'Automatique'], ['light', 'Clair'], ['dark', 'Sombre']])}<p class="sub" id="p-theme">${themed()}</p>${choice('calm', 'Effets visuels', calm ? '1' : '0', [['0', 'Complets'], ['1', 'Réduits']])}<p class="sub" id="p-calm">${CALMS[calm ? 1 : 0]}</p>
  <h3>Combat</h3>${choice('pace', 'Rythme', pace, ['step', '1', '2', '4'].map(k => [k, PACES[k][0]]))}<p class="sub" id="p-pace">${PACES[pace][1]}</p>
  <div class="foot"><button class="main" id="p-ok">Fermer</button></div>`;
  d.oninput = e => { const { id, name, value } = e.target; if (e.target.type === 'range') { e.target.nextElementSibling.textContent = pc(+value); volumes(+$('v-m').value, +$('v-f').value); store.set(id === 'v-m' ? 'music' : 'sound', value); } if (name === 'lang') { store.set('lang', value); location.reload(); } if (name === 'theme') { store.set('theme', value); theming(); $('p-theme').textContent = themed(); } if (name === 'calm') { setCalm(value === '1'); store.set('calm', value); } if (name === 'pace') { setPace(value); $('p-pace').textContent = PACES[value][1]; } if (name === 'calm') $('p-calm').textContent = CALMS[value]; };
  d.onchange = e => { if (e.target.id === 'v-f') sfx('clang', 0, 2); }; d.onclick = e => { if (e.target === d || e.target.id === 'p-ok') d.close(); }; d.showModal(); d.scrollTop = 0;
}
// The fixed words of the page, written here so that they follow the language too.
for (const [q, t] of [['#b-new', 'Menu'], ['#b-rules', 'Guide'], ['#b-prefs span', 'Réglages'], ['#b-auto', 'Auto'], ['[data-o=realm]', 'Royaume'], ['[data-o=advise]', 'Conseil'], ['[data-o=week]', 'Fin de semaine'], ['aside h2', 'Ordre de jeu'], ['aside h2:last-of-type', 'Journal']]) document.querySelector(q).textContent = t;
$('b-speed').title = 'Rythme du jeu'; $('b-auto').title = 'L’ordinateur joue à votre place'; $('b-prefs').title = 'Réglages'; $('b-prefs').setAttribute('aria-label', 'Réglages');
$('b-prefs').onclick = prefs;
$('b-new').onclick = () => menu(); $('b-rules').onclick = () => $('rules').showModal();

// ---- Dialogs
let mineF = FACTIONS[store.get('army')] ? store.get('army') : 'royaume', foeF = mineF === 'chaos' ? 'royaume' : 'chaos';
const learned = () => Math.min(LESSONS.length, +store.get('learned') || 0);
// The home page: one card for each way to play. The free battle and the lessons open in a window of their own.
function menu() {
  mood('map', mineF);
  const n = learned(), rec = (store.get('record') || '0,0').split(',').map(Number), d = $('start');
  const card = (id, pic, title, text, go, tag = '') => `<button class="card" id="${id}"><span class="pic" style="background-image:var(--p-${pic})">${tag ? `<em>${tag}</em>` : ''}</span><span class="txt"><strong>${title}</strong><span>${text}</span><u>${go}</u></span></button>`;
  d.innerHTML = `${poster('accueil', LOGO || '<p class="title">EoGIS <b>Conquest</b></p>')}<div id="s-top"><button id="s-rules">Guide</button><button id="s-prefs" class="gear">${$('b-prefs').innerHTML}</button></div>
  <div class="home">${conquestMenu()}
  ${card('s-free', 'bataille', 'Bataille libre', rec[0] + rec[1] ? `Un combat unique, avec l’armée de votre choix. Jusqu’ici : ${plural(rec[0], 'victoire')}, ${plural(rec[1], 'défaite')}.` : 'Un combat unique, avec l’armée de votre choix.', 'Choisir mon armée')}
  ${card('s-learn', 'entrainement', 'Entraînement', n === LESSONS.length ? 'Les cinq leçons sont réussies. Vous pouvez les rejouer.' : n ? `${n > 1 ? n + ' leçons réussies' : '1 leçon réussie'} sur ${LESSONS.length}.` : 'Cinq petits combats, une idée à la fois.', n && n < LESSONS.length ? 'Continuer' : 'Voir les leçons', !n && !saved() ? 'Commencez ici' : '')}</div>`;
  d.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { d.close(); if (b.dataset.c === 'load') openConquest(saved()); else newConquest(); }; });
  d.querySelector('.war .pic').onclick = () => d.querySelector('.war .main').click();
  $('s-prefs').onclick = prefs; $('s-rules').onclick = () => $('rules').showModal(); $('s-free').onclick = freeBattle; $('s-learn').onclick = training;
  if (!d.open) d.showModal();
}
// A window that takes the place of the home page, on the same painted background. Escape and "Retour" go back.
function room(draw, act) {
  const d = $('ask'); $('start').close(); d.classList.add('first'); d.onclose = () => { d.classList.remove('first'); d.onclose = d.onchange = null; };
  d.oncancel = () => setTimeout(menu); d.innerHTML = draw(); d.onclick = e => { const v = e.target.closest('[data-v]')?.dataset.v; if (!v) return; if (v === 'no') { d.close(); menu(); } else act(v, d); };
  if (!d.open) d.showModal(); d.scrollTop = 0; return d;
}
const armies = (name, cur, text) => `<div class="pick">${PLAYABLE.map(k => `<label><input type="radio" name="${name}" value="${k}" ${k === cur ? 'checked' : ''}><div class="top" data-f="${k}" style="${colors(k)}">${ART['blason-' + k] ? blason(k) : icon(CREST[k])}</div><div class="txt"><strong>${FACTIONS[k].name}</strong><p>${text(k)}</p></div></label>`).join('')}</div>`;
function freeBattle() {
  const foes = () => { const f = PLAYABLE.filter(k => k !== mineF); if (!f.includes(foeF)) foeF = f[0]; return `<legend>Contre</legend>${f.map(k => `<label><input type="radio" name="foe" value="${k}" ${k === foeF ? 'checked' : ''}> ${FACTIONS[k].short}</label>`).join('')}`; };
  const d = room(() => `<h2>Bataille libre</h2><p>Cinq unités de chaque côté. Choisissez votre armée.</p>${armies('army', mineF, k => FACTIONS[k].motto)}<div class="foot"><fieldset id="foes">${foes()}</fieldset><button data-v="no">Retour</button><button class="main" data-v="go" id="s-go">Partir en guerre</button></div>`,
    () => { d.close(); store.set('army', mineF); start(); });
  d.onchange = e => { if (e.target.name === 'army') { mineF = e.target.value; $('foes').innerHTML = foes(); } else foeF = e.target.value; };
}
function training() {
  const n = learned();
  room(() => `<h2>Entraînement</h2><p>${n === LESSONS.length ? 'Les cinq leçons sont réussies. Vous pouvez les rejouer.' : 'Chaque leçon est un petit combat qui explique une seule idée. La suivante s’ouvre quand vous gagnez.'}</p>
  <div class="steps">${LESSONS.map((l, i) => `<button data-v="${i}" data-l="${i}" ${i === n ? 'class="main" autofocus' : ''} ${i > n ? 'disabled' : ''}><b>${i < n ? '✓' : i + 1}</b><span><strong>${l.name}</strong><small>${ABOUT[i]}</small></span></button>`).join('')}</div><div class="foot"><button data-v="no">Retour</button></div>`, (v, d) => { d.close(); start(LESSONS[+v]); });
}
const ABOUT = ['Déplacer, attaquer, lire les dés.', 'Piquiers et arbalétriers : protéger ses tireurs.', 'Lancer la cavalerie au bon moment.', 'Faire fuir l’ennemi et lancer des sorts.', 'Abattre un géant à plusieurs.'];
// Without argument: a free battle. With a lesson, or with a battle coming from the conquest.
function start(L = null) {
  war = L?.battle ? L : null; if (war) L = null; gen++; if (!war) { document.body.classList.remove('conquest'); $('conquest').hidden = true; } waiting = null; lesson = L; told = new Set(); coach = ''; if (auto) $('b-auto').click();
  const seed = (Math.random() * 2 ** 32) >>> 0; S = war ? war.S : L ? newBattle('royaume', L.foe, seed, lessonSetup(L)) : newBattle(mineF, foeF, seed);
  busy = false; spell = armed = hover = picked = null; firm = magic = false; dice = ''; $('log').innerHTML = ''; if ($('end').open) $('end').close();
  phase = L ? 'play' : 'deploy'; drawBoard(); panels(); show();
  mood('battle', S.heroes[0].f); if (L) { busy = true; versus().then(ok => ok && play(advance(S))); return; }
  tray('<p><b>Placez vos troupes</b></p><p class="sub">Touchez une unité, puis une case claire. Sur une case occupée, les deux unités échangent leur place. Mettez les tireurs derrière.</p>');
}
// Victory: the crest of the winner in a golden light, embers rising from the battlefield.
function triumph() {
  const { width: w, height: h } = $('field').viewBox.baseVal, f = S.heroes[me].f, d = document.createElement('div');
  for (let i = 0; i < (calm ? 20 : 90); i++) FX.add({ kind: 'ember', x: Math.random() * w, y: h * (.55 + Math.random() * .5), vx: (Math.random() - .5) * 20, vy: -(50 + Math.random() * 110), life: 1.6 + Math.random() * 1.8, wait: Math.random() * 1.1, size: 2 + Math.random() * 3.5, spin: 1 + Math.random() * 2.5, color: ['#ffb02e', '#ff7a1c', '#ffd76a'][i % 3] });
  d.className = 'triumph'; d.innerHTML = `<i></i>${blason(f)}<b>Victoire</b>`; $('field').parentElement.append(d); setTimeout(() => d.remove(), 2700);
}
async function finish() {
  const g0 = gen, ok0 = S.over.win === me; mood(null); sfx(ok0 ? 'win' : 'lose'); if (ok0) triumph();
  await (ok0 && !auto ? new Promise(r => setTimeout(r, speed() > 1 ? 1500 : 2300)) : sleep(auto ? 600 : 1500)); if (g0 !== gen) return;
  const w = S.over.win, won = w === me, L = lesson, i = LESSONS.indexOf(L), last = i === LESSONS.length - 1;
  if (L) { if (won) store.set('learned', Math.max(learned(), i + 1)); }
  else if (w >= 0 && !war) { const rec = (store.get('record') || '0,0').split(',').map(Number); rec[won ? 0 : 1]++; store.set('record', rec.join()); }
  const rows = [0, 1].map(s => `<tr><th colspan="3">${FACTIONS[S.heroes[s].f].name}</th></tr>` + S.units.filter(u => u.side === s).map(u => `<tr><td>${u.T.name}</td><td>${count(u)} sur ${u.T.n}</td><td>${u.w ? '' : 'perdue'}</td></tr>`).join('')).join('');
  $('end').innerHTML = `${poster(won ? 'victoire' : 'defaite')}<h2>${won ? 'Victoire' : w < 0 ? 'Match nul' : 'Défaite'}</h2><p>${S.over.time ? `Après ${LAST_ROUND} tours, l’armée la mieux conservée l’emporte.` : won ? 'Le champ de bataille est à vous.' : 'Votre armée est balayée. Le bouton Conseil peut vous proposer une action et l’expliquer.'}</p>${L ? `<h3>À retenir</h3><ul>${L.learnt.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}<table>${rows}</table><div class="foot">${L && won ? `<button class="main" id="e-next">${last ? 'Vers la vraie bataille' : `Combat suivant : ${LESSONS[i + 1].name}`}</button><button id="e-again">Rejouer</button>` : `<button class="main" id="e-again">${L ? 'Réessayer' : 'Revanche'}</button>`}<button id="e-menu">Menu</button></div>`;
  if (war) { const w0 = war; $('end').innerHTML = `${poster(won ? 'victoire' : 'defaite')}<h2>${won ? 'Victoire' : 'Défaite'}</h2><p>${S.over.time ? `Après ${LAST_ROUND} tours, l’armée la mieux conservée l’emporte.` : ''} Un cinquième des combattants tombés rejoint l’armée victorieuse.</p><table>${rows}</table><div class="foot"><button class="main" id="e-map">Retour à la carte</button></div>`; $('e-map').onclick = () => { $('end').close(); phase = 'end'; w0.done(w0.S); }; $('end').showModal(); $('end').scrollTop = 0; return; }
  $('e-again').onclick = () => start(L); $('e-menu').onclick = () => { $('end').close(); menu(); };
  if (L && won) $('e-next').onclick = () => { if (last) { $('end').close(); freeBattle(); } else start(LESSONS[i + 1]); };
  $('end').showModal(); $('end').scrollTop = 0;
}
$('rules').innerHTML = `<div class="foot top0"><h2>Guide</h2><button class="main" id="r-ok">Fermer</button></div>
<h3>L’essentiel</h3><ul><li>Frappez le premier : la riposte ne vient que des survivants.</li><li>Placez les unités solides devant, les tireurs derrière.</li><li>Attaquez à plusieurs la même cible.</li><li>Regardez l’annonce avant de confirmer : elle dit si l’échange est bon.</li></ul>
${[...PLAYABLE, 'neutre'].map(k => [k, FACTIONS[k]]).map(([k, F]) => `<h3>${F.name}</h3>${F.units.map(u => `<div class="unitrow">${mini(u.k, k)}<div><strong>${u.name}</strong>${advice(u.k)}</div></div>`).join('')}`).join('')}
<h3>Conquête</h3><ul><li>Tenez ${GOAL} grandes cités pour gagner. Elles rapportent plus d’or et fournissent les recrues.</li><li>Un héros se déplace de 2 territoires par semaine sur vos terres. Une attaque, un col ou une traversée met fin à son voyage.</li><li>Un héros laissé dans une cité renforce sa garnison.</li><li>Les territoires marqués d’un trésor sont gardés par un monstre : troll, vouivre ou cyclope.</li><li>Un héros vaincu perd son armée. Vous pouvez en engager un autre depuis Royaume.</li></ul>
<h3>Combat</h3><ul><li>On lance un dé par attaque. Chaque touche peut être annulée par un dé de sauvegarde, que les armes perforantes rendent plus difficile.</li><li>L’unité attaquée riposte, une fois par tour.</li><li>Une unité au contact d’un ennemi ne peut plus tirer.</li><li>Passer à côté d’un ennemi arrête le mouvement, sauf en volant.</li><li>Après ${LAST_ROUND} tours, l’armée la mieux conservée gagne.</li></ul>
<h3>Moral</h3><ul><li>Une unité qui perd d’un coup un quart de ses forces lance deux dés. Au-dessus de son moral, elle fuit.</li><li>Elle tente de se rallier à chaque tour. Après deux échecs, elle est perdue si elle a atteint le bord du plateau.</li></ul>
<h3>Terrain</h3><ul><li>Forêt : coûte 2 en mouvement, et les tirs y touchent moins bien.</li><li>Colline : +1 pour toucher une cible plus basse.</li><li>Rochers : infranchissables, sauf en volant.</li></ul>
<h3>Magie</h3><ul><li>Votre héros lance un sort par tour, sans consommer l’action de l’unité.</li><li>Il regagne 1 point de magie par tour.</li></ul>
<h3>Crédits</h3><p class="sub">Bruitages adaptés de Battle for Wesnoth (GPL 2 ou plus) et du RPG Sound Pack d’artisticdude (CC0). Carte d’après Natural Earth. Code sous licence MIT. Détails et sources : github.com/justeau/eogis-conquest</p>`;
$('r-ok').onclick = () => $('rules').close();
for (const q of [small, upright]) q.addEventListener('change', () => { if (!S || document.body.classList.contains('conquest')) return; drawBoard(); panels(); show(armed); });
