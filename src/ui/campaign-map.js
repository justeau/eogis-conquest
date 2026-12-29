// ---- Map
const TINT = { royaume: '#8fb0e6', chaos: '#e08a78', elfes: '#8ccb98' },
  SHIFT = { flandre: [-20, -34], rhenanie: [12, 0], pannonie: [6, 0], aragon: [6, 0] };
const SEASONS = [
    ['printemps', 'pollen'],
    ['été', null],
    ['automne', 'leaves'],
    ['hiver', 'snow'],
  ],
  season = () => SEASONS[Math.floor((campaign.turn - 1) / 4) % 4];
let mapFx = null,
  fires = [];
// Sea lanes are curves: three points, and along() gives the place at t between 0 and 1.
const laneCurve = e => {
    const [a, b] = e.split('-').map(landInfo);
    return [a, { x: (a.x + b.x) / 2 + (a.y - b.y) * 0.16, y: (a.y + b.y) / 2 + (b.x - a.x) * 0.16 }, b];
  },
  along = ([a, m, b], t) => [
    (1 - t) ** 2 * a.x + 2 * t * (1 - t) * m.x + t * t * b.x,
    (1 - t) ** 2 * a.y + 2 * t * (1 - t) * m.y + t * t * b.y,
  ];
// Draws the whole map once, when the campaign opens. drawState() then updates what changes.
function drawMap() {
  const castle =
      '<path d="M-11 8V-6h4v3h3v-9h8v9h3v-3h4V8z"/><path d="M-2 8V3a2 2 0 0 1 4 0V8z" class="door"/><path class="pole" d="M0-12V-24"/><path class="flag" d="M0-24L12-20.500L0-17z"/>',
    lane = c =>
      SEA.map(e => {
        const [a, m, b] = laneCurve(e);
        return `<path class="lane${c}" d="M${a.x} ${a.y}Q${m.x} ${m.y} ${b.x} ${b.y}"/>`;
      }).join('');
  const peak =
      '<path class="ink" d="M-19 8L-9-10L-3-2L6-17L20 8z"/><path class="cap" d="M6-17L11-8L7-10L3-7L1-9zM-9-10L-6-5L-9-6L-12-5z"/>',
    mid = e => MAP.adj[e] || MAP.adj[e.split('-').reverse().join('-')],
    keys = Object.keys(MAP.terr);
  // Small woods and hills scattered inside the lands, away from the towns; sea points for the waves.
  const g = document.createElement('canvas').getContext('2d'),
    shapes = keys.map(k => [k, new Path2D(landInfo(k).d)]),
    far = new Path2D(MAP.land),
    waves = [],
    bits = [];
  let q = 77;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 900; n++) {
    const x = rnd() * MAP.w,
      y = rnd() * MAP.h,
      hit = shapes.find(z => g.isPointInPath(z[1], x, y));
    if (!hit) {
      if (waves.length < 90 && !g.isPointInPath(far, x, y)) waves.push([x, y, rnd() * 6]);
      continue;
    }
    if (
      bits.length > 190 ||
      keys.some(k => Math.hypot(landInfo(k).x - x, (landInfo(k).y - y - 4) * 1.3) < 34) ||
      bits.some(b => Math.hypot(b[0] - x, b[1] - y) < 17)
    )
      continue;
    const gr = landInfo(hit[0]).group;
    bits.push([
      x,
      y,
      gr === 'nord' || gr === 'levant'
        ? rnd() < 0.8
          ? 'fir'
          : 'hill'
        : gr === 'orient' || gr === 'hispanies'
          ? rnd() < 0.6
            ? 'hill'
            : 'oak'
          : rnd() < 0.65
            ? 'oak'
            : 'hill',
    ]);
  }
  const bit = {
    fir: '<path d="M0-11L4-2H-4zM0-6L5 3H-5z" class="fir"/>',
    oak: '<path d="M-.8 4V0H.8V4z" fill="#5b3f26"/><circle cy="-3" r="4.500" class="oak"/>',
    hill: '<path d="M-7 3Q-1-8 7 3" class="hil"/>',
  };
  const passes = PASS.map(mid).filter(Boolean),
    pic = (n, h) => stand(ART['carte-' + n], h);
  const drawnBit = ([x, y, k]) => `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})">${bit[k]}</g>`;
  // The mark of a town: the painted picture when there is one, else a small drawing.
  const mark = k => {
    if (GREAT.includes(k))
      return ART['carte-cite-neutre']
        ? '<g transform="translate(0 9)" class="cite"></g>'
        : `<g class="castle">${castle}</g>`;
    return ART['carte-village']
      ? `<g transform="translate(0 7)">${pic('village', 21)}</g>`
      : '<path class="hut" d="M-6 4V-1L0-6L6-1V4z"/>';
  };
  const town = k => {
    const { x, y, name } = landInfo(k),
      [dx, dy] = SHIFT[k] || [0, 0];
    return `<g class="town" id="tw-${k}" transform="translate(${x} ${y})">${mark(k)}<text x="${dx}" y="${21 + dy}">${name}</text></g>`;
  };
  $('map').classList.toggle('painted', PAINTED);
  $('map').innerHTML = `<svg id="mapsvg" role="img" aria-label="Carte des territoires">
      <defs>
      <radialGradient id="sg" gradientUnits="userSpaceOnUse" cx="480" cy="500" r="900"><stop offset="0" stop-color="#8fc0c9"/>
      <stop offset="1" stop-color="#3f7888"/>
      </radialGradient>
      </defs>
      <rect x="-600" y="-600" width="2300" height="2200" fill="${PAINTED ? '#14252c' : 'url(#sg)'}"/>
  ${
    PAINTED
      ? `<image id="atlas" x="${-AX}" y="${-AY}" width="${MAP.w + 2 * AX}" height="${MAP.h + 2 * AY}"/>`
      : `<g class="shore">${keys.map(k => `<path d="${landInfo(k).d}"/>`).join('')}<path d="${MAP.land}"/></g>
    <path class="far" d="${MAP.land}"/>`
  }
  <g transform="translate(66 330) scale(1.500)" class="rose">
    <circle r="21"/>
    <path d="M0-31L5-5L0 0L-5-5zM0 31L5 5L0 0L-5 5zM-31 0L-5-5L0 0L-5 5zM31 0L5-5L0 0L5 5z"/><text y="-34">N</text></g>
  ${
    ART['carte-serpent']
      ? `<g transform="translate(105 575)">
    <g class="sea">${pic('serpent', 52)}</g>
    </g>`
      : '<path class="serpent" d="M70 560q8-22 20 0t20 0t20 0q6-26 22-20l10 4l-8 5q-8 1-10 14"/>'
  }
  ${lane('')}
  <g id="lands">${keys.map(k => `<path class="land" data-k="${k}" d="${landInfo(k).d}"/>`).join('')}</g>
  ${lane(' over')}
  <g class="bits">${PAINTED ? '' : bits.map(drawnBit).join('')}</g>
  <g class="peaks">${PAINTED ? '' : passes.map(m => `<g transform="translate(${m[0]} ${m[1]})">${peak}</g>`).join('')}</g>
    <g id="marks"></g>
    </svg>
  <svg id="maptop" aria-hidden="true">
    ${keys.map(town).join('')}
    <g id="lords"></g>
    </svg>
    <div class="tint"></div>
    <div class="zoom"><button data-z=".7" aria-label="Agrandir">+</button><button data-z="1.430" aria-label="Réduire">−</button></div>`;
  if (PAINTED) paintMap(bits, passes).then(u => $('atlas')?.setAttribute('href', u));
  mapFx = makeFx($('map'), () => {
    const w = $('map').clientWidth,
      h = $('map').clientHeight,
      k = w / view.w;
    return { s: k, x: -(view.x - view.w / 2) * k, y: -(view.y - (view.w * h) / w / 2) * k };
  });
  const ships = SEA.filter((e, i) => i % 2 === 0).map((e, i) => [
      laneCurve(e),
      i * 0.37,
      0.018 + (i % 3) * 0.005,
    ]),
    clouds = Array.from({ length: 6 }, (_, i) => [
      i * 260,
      90 + ((i * 197) % 800),
      5 + (i % 3) * 2.5,
      0.8 + (i % 4) * 0.22,
    ]);
  mapFx.scenery([
    (g, t) => {
      g.strokeStyle = '#eaf6f7';
      g.lineWidth = 1.4;
      g.lineCap = 'round';
      for (const [x, y, p] of waves) {
        const a = Math.sin(t * 0.9 + p);
        if (a < 0.1) continue;
        g.globalAlpha = a * 0.6;
        g.beginPath();
        g.arc(x - 4, y, 4, Math.PI, 0);
        g.arc(x + 4, y, 4, Math.PI, 0);
        g.stroke();
      }
    },
    (g, t) => {
      for (const [c, p, v] of ships) {
        const u = (t * v + p) % 2,
          k = u > 1 ? 2 - u : u;
        if (k < 0.1 || k > 0.9) continue;
        const [x, y] = along(c, k),
          [x2] = along(c, k + 0.01),
          d = (x2 > x ? 1 : -1) * (u > 1 ? -1 : 1);
        g.save();
        g.globalAlpha = Math.min(1, (k - 0.1) * 12, (0.9 - k) * 12);
        g.translate(x, y + Math.sin(t * 2 + p) * 1.2);
        g.scale(d * 1.15, 1.15);
        g.rotate(Math.sin(t * 1.6 + p) * 0.06);
        if (ART['carte-bateau']) {
          const a = ART['carte-bateau'],
            h = 27;
          g.drawImage(a.im, (-a.w * h) / a.h / 2, 7 - h, (a.w * h) / a.h, h);
          g.restore();
          continue;
        }
        g.fillStyle = '#5a3a20';
        g.strokeStyle = '#241a14';
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(-10, 0);
        g.lineTo(11, -1);
        g.quadraticCurveTo(7, 6, 0, 6);
        g.quadraticCurveTo(-8, 6, -10, 0);
        g.fill();
        g.stroke();
        g.fillStyle = '#fbf3dc';
        g.beginPath();
        g.moveTo(-6, -2);
        g.quadraticCurveTo(7, -9, -4, -17);
        g.quadraticCurveTo(0, -9, -6, -2);
        g.fill();
        g.stroke();
        g.beginPath();
        g.moveTo(2, -2);
        g.quadraticCurveTo(13, -7, 3, -14);
        g.quadraticCurveTo(6, -8, 2, -2);
        g.fill();
        g.stroke();
        g.restore();
      }
    },
    (g, t) => {
      const now = performance.now();
      fires = fires.filter(f => f.until > now);
      for (const f of fires)
        if (Math.random() < 0.35)
          mapFx.add({
            kind: 'dot',
            x: f.x + (Math.random() - 0.5) * 16,
            y: f.y,
            vx: 5,
            vy: -20,
            life: 1.6,
            size: 4,
            grow: 1.6,
            fade: 1,
            alpha: 0.6,
            color: Math.random() < 0.35 ? '#ff8a3a' : '#5b524c',
          });
    },
    (g, t) => {
      for (const [x0, y, v, k] of clouds) {
        const x = ((x0 + t * v) % (MAP.w + 500)) - 250;
        for (const [c, dx, dy, a] of [
          ['#10252b', 16, 34, 0.1],
          ['#ffffff', 0, 0, 0.25],
        ]) {
          g.globalAlpha = a;
          g.fillStyle = c;
          g.beginPath();
          for (const [cx, cy, r] of [
            [-34, 4, 17],
            [-14, -5, 23],
            [12, -2, 26],
            [36, 5, 16],
          ]) {
            g.moveTo(x + dx + (cx + r) * k, y + dy + cy * k);
            g.arc(x + dx + cx * k, y + dy + cy * k, r * k, 0, 7);
          }
          g.fill();
        }
      }
    },
    (g, t) => {
      g.strokeStyle = '#1f2a2e';
      g.lineWidth = 1.3;
      for (const [y0, v, p] of [
        [330, 21, 0],
        [640, 17, 700],
      ]) {
        const x = ((t * v + p) % (MAP.w + 300)) - 150;
        g.globalAlpha = 0.75;
        for (const [dx, dy] of [
          [0, 0],
          [-9, -6],
          [-9, 7],
          [-18, -12],
          [-19, 13],
        ]) {
          const f = Math.sin(t * 7 + dx) * 2.6;
          g.beginPath();
          g.moveTo(x + dx - 4, y0 + dy - f + Math.sin(t * 0.4) * 20);
          g.lineTo(x + dx, y0 + dy + Math.sin(t * 0.4) * 20);
          g.lineTo(x + dx + 4, y0 + dy - f + Math.sin(t * 0.4) * 20);
          g.stroke();
        }
      }
    },
  ]);
  mapFx.sky(season()[1]);
}
// Smoke, sparks and noise where a battle takes place.
const battleAt = (k, big) => {
  const { x, y } = landInfo(k);
  sfx('clash');
  fires.push({ x, y: y - 4, until: performance.now() + (big ? 14000 : 7000) });
  mapFx.burst(x, y - 8, {
    n: big ? 34 : 18,
    kind: 'spark',
    color: ['#fff6cf', '#ffd25a', '#ff8a3a'],
    v: 150,
    life: 0.5,
    size: 2,
    drag: 2,
  });
  mapFx.add({ kind: 'ring', x, y, r: 44, color: '#fff3c4', size: 5, life: 0.7 });
};
// The week announced over the map.
function banner(t, sub) {
  const e = document.createElement('div');
  e.className = 'week';
  e.innerHTML = `<strong>${t}</strong><span>${sub}</span>`;
  $('map').append(e);
  setTimeout(() => e.remove(), 2200);
}
const pause = ms => new Promise(r => setTimeout(r, calm ? ms / 3 : ms));
// Applies `view`: x, y is the centre and w the width shown. Keeps the map within the screen.
function setView() {
  const b = $('map').getBoundingClientRect();
  if (!b.width) return;
  const r = b.height / b.width;
  view.w = Math.max(230, Math.min(view.w, Math.max(MAP.w, MAP.h / r)));
  const h = view.w * r,
    lim = (v, s, max) => (s >= max ? max / 2 : Math.max(s / 2 - 20, Math.min(max + 20 - s / 2, v)));
  view.x = lim(view.x, view.w, MAP.w);
  view.y = lim(view.y, h, MAP.h);
  for (const id of ['mapsvg', 'maptop'])
    $(id).setAttribute('viewBox', `${view.x - view.w / 2} ${view.y - h / 2} ${view.w} ${h}`);
  mapFx?.wake();
}
function centreOn(k) {
  view.x = landInfo(k).x;
  view.y = landInfo(k).y;
  setView();
}
// What changes during the game: owners, possible moves, cities and heroes.
function drawState() {
  for (const p of document.querySelectorAll('#lands .land')) {
    const o = campaign.terr[p.dataset.k].o;
    p.style.fill = PAINTED
      ? o
        ? { royaume: '#1a5cff', chaos: '#d42a1c', elfes: '#13a05a' }[o]
        : ''
      : TINT[o] || '';
  }
  const reachableLands = chosenHero ? moves(campaign, chosenHero) : new Map(),
    marks = [];
  for (const [k, v] of reachableLands)
    marks.push(`<path class="${v.attack ? 'att' : 'mov'}" d="${landInfo(k).d}"/>`);
  if (selectedLand) marks.push(`<path class="sel" d="${landInfo(selectedLand).d}"/>`);
  $('marks').innerHTML = marks.join('');
  for (const k of GREAT) {
    const o = campaign.terr[k].o,
      e = $('tw-' + k);
    e.style.setProperty('--c', o ? FACTIONS[o].color : '#8a8272');
    const c = e.querySelector('.cite'),
      n = 'carte-cite-' + (o || 'neutre');
    if (c && c.dataset.n !== n) {
      c.dataset.n = n;
      c.innerHTML = stand(ART[n] || ART['carte-cite-neutre'], 44);
    }
  }
  // Heroes keep their element from one drawing to the next, so that they ride across the map.
  for (const f of PLAYABLE)
    for (const hero of campaign.fac[f].heroes) {
      let e = $('L-' + hero.id);
      if (!hero.at) {
        e?.remove();
        continue;
      }
      if (!e) {
        e = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        e.id = 'L-' + hero.id;
        e.style.cssText = colors(f);
        e.innerHTML = `<ellipse class="halo" cy="1" rx="21" ry="10"/>
          <ellipse class="coin" rx="16" ry="7"/>
          <g transform="translate(0 2) scale(.72)">${lordFigure(f)}</g>
          <circle class="can" cx="17" cy="-30" r="5"/>`;
        $('lords').append(e);
      }
      e.setAttribute(
        'class',
        `lord${hero === chosenHero ? ' on' : ''}${hero.f === campaign.me && hero.mv > 0 && !locked ? ' ready' : ''}`,
      );
      e.dataset.k = hero.at;
      e.style.transform = `translate(${landInfo(hero.at).x + (GREAT.includes(hero.at) ? 25 : 16)}px,${landInfo(hero.at).y + 3}px)`;
    }
}
// Redraws everything after an order.
function drawCampaign() {
  drawState();
  const realm = campaign.fac[campaign.me];
  $('round').textContent = `Semaine ${campaign.turn}, ${season()[0]}`;
  $('map').dataset.season = SEASONS.indexOf(season());
  const city = ART['carte-cite-neutre'],
    cityIcon = city ? `<img class="glyph city" src="${city.src}" alt="">` : '';
  $('purse').innerHTML =
    `<span><b>${realm.gold}</b>${GOLD} <i>+${income(campaign, campaign.me)}</i></span>` +
    `<span>${cityIcon}<b>${greats(campaign, campaign.me).length}</b> sur ${GOAL} grandes cités</span>`;
  for (const b of $('orders').children) b.disabled = locked;
  drawPanel();
}
