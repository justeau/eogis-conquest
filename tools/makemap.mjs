// Cuts Europe into game territories and writes src/rules/map.js. Country shapes: Natural Earth (public domain).
// node tools/makemap.mjs <countries.json>   Run again only to change the territories.
import { readFileSync, writeFileSync } from 'node:fs';
const world = JSON.parse(readFileSync(process.argv[2]));
// key: [name, city, lon, lat, group, countries it may take land from]. Land goes to the closest city among those allowed.
const T = {
  thule: ['Thulé', 'Givrelac', -18.8, 64.8, 'iles', 'ISL'],
  erin: ['Érin', 'Trèflemont', -6.8, 53.3, 'iles', 'IRL'],
  caledonie: ['Calédonie', 'Brumecairn', -3.6, 56.2, 'iles', 'GBR'],
  albion: ['Albion', 'Blanchefalaise', -0.9, 51.6, 'iles', 'GBR IMN'],
  lusitanie: ['Lusitanie', 'Ventlarge', -8.6, 39.2, 'hispanies', 'PRT'],
  castille: ['Castille', 'Rochefauve', -4.2, 40.3, 'hispanies', 'ESP'],
  aragon: ['Aragon', 'Tourmarine', 1.2, 41.6, 'hispanies', 'ESP AND'],
  neustrie: ['Neustrie', 'Hautegarde', 1.6, 48.6, 'gaules', 'FRA'],
  aquitaine: ['Aquitaine', 'Rougebrique', 0.6, 44.2, 'gaules', 'FRA'],
  bourgogne: ['Bourgogne', 'Clairvigne', 5.0, 45.7, 'gaules', 'FRA MCO'],
  flandre: ['Flandre', 'Beffroy', 4.9, 51.2, 'gaules', 'BEL NLD LUX'],
  rhenanie: ['Rhénanie', 'Pont-aux-Flèches', 7.6, 51.2, 'germanies', 'DEU'],
  saxe: ['Saxe', 'Ferrelande', 12.6, 52.4, 'germanies', 'DEU'],
  baviere: ['Bavière', 'Moussebière', 11.3, 48.4, 'germanies', 'DEU'],
  alpes: ['Les Alpes', 'Valcouronne', 14.4, 47.5, 'germanies', 'AUT CHE LIE'],
  lombardie: ['Lombardie', 'Soieval', 9.7, 45.2, 'italies', 'ITA'],
  latium: ['Latium', 'Septcollines', 12.6, 42.4, 'italies', 'ITA SMR'],
  sicile: ['Deux-Siciles', 'Cendrebaie', 15.6, 39.6, 'italies', 'ITA MLT'],
  jutland: ['Jutland', 'Port-Sirène', 9.9, 55.9, 'nord', 'DNK'],
  fjords: ['Terre des Fjords', 'Corneroche', 9.8, 60.6, 'nord', 'NOR'],
  svealie: ['Svéalie', 'Sylvelune', 16.2, 60.2, 'nord', 'SWE'],
  millelacs: ['Mille-Lacs', 'Lunelac', 25.6, 62.0, 'nord', 'FIN ALA'],
  ambre: ['Côte d’Ambre', 'Port-Doré', 24.6, 56.9, 'marches', 'EST LVA LTU'],
  mazovie: ['Mazovie', 'Grandplaine', 20.0, 52.1, 'marches', 'POL'],
  boheme: ['Bohême', 'Centclochers', 15.6, 49.8, 'marches', 'CZE SVK'],
  pannonie: ['Pannonie', 'Deuxrives', 19.3, 47.2, 'marches', 'HUN'],
  illyrie: ['Illyrie', 'Pierrelongue', 16.6, 45.0, 'balkans', 'SVN HRV BIH'],
  mesie: ['Mésie', 'Fortblanc', 20.8, 43.6, 'balkans', 'SRB MNE Kosovo MKD ALB'],
  dacie: ['Dacie', 'Noirgouffre', 25.2, 45.6, 'balkans', 'ROU MDA'],
  thrace: ['Thrace', 'Roseraie', 24.9, 42.7, 'balkans', 'BGR'],
  hellade: ['Hellade', 'Marbrecime', 22.4, 38.9, 'balkans', 'GRC'],
  polesie: ['Polésie', 'Tourbefort', 28.0, 53.5, 'levant', 'BLR'],
  ruthenie: ['Ruthénie', 'Dorcoupole', 29.0, 50.2, 'levant', 'UKR'],
  scythie: ['Scythie', 'Selmarine', 33.0, 46.8, 'levant', 'UKR'],
  novgorod: ['Novgorod', 'Nuitclaire', 33.2, 60.6, 'levant', 'RUS'],
  moscovie: ['Moscovie', 'Murs-Rouges', 38.6, 55.2, 'levant', 'RUS'],
  steppes: ['Grandes Steppes', 'Crinevent', 42.5, 48.3, 'levant', 'RUS'],
  bithynie: ['Bithynie', 'Portedor', 29.5, 39.8, 'orient', 'TUR'],
  anatolie: ['Anatolie', 'Hautplateau', 35.0, 39.2, 'orient', 'TUR'],
};
// Lambert equal-area centred on Europe, in map units.
const D = Math.PI / 180,
  L0 = 14 * D,
  P0 = 51 * D,
  G = 1,
  SC = 1420,
  OX = 500,
  OY = 520,
  MW = 1080,
  MH = 960;
const proj = (lon, lat) => {
  const l = lon * D - L0,
    p = lat * D,
    k = Math.sqrt(2 / (1 + Math.sin(P0) * Math.sin(p) + Math.cos(P0) * Math.cos(p) * Math.cos(l)));
  return [
    OX + SC * k * Math.cos(p) * Math.sin(l),
    OY - SC * k * (Math.cos(P0) * Math.sin(p) - Math.sin(P0) * Math.cos(p) * Math.cos(l)),
  ];
};
const W = MW + 2,
  H = MH + 2,
  grid = new Uint8Array(W * H),
  keys = Object.keys(T),
  OTHER = 250; // one empty cell all round
const seat = Object.fromEntries(keys.map(k => [k, proj(T[k][2], T[k][3])]));
const wob = (x, y) => [
  x + 9 * Math.sin(y / 17) + 5 * Math.sin(y / 7 + 2) + 4 * Math.sin((x + y) / 11),
  y + 9 * Math.sin(x / 19 + 1) + 5 * Math.sin(x / 8) + 4 * Math.sin((x - y) / 13),
];
for (const f of world.features) {
  const p = f.properties;
  if ((p.x < -35 || p.x > 75 || p.y < 15) && p.i3 !== 'RUS') continue;
  const id = p.i3 === '-99' ? p.en : p.i3,
    own = keys.filter(k => T[k][5].split(' ').includes(id));
  for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
    if (poly[0].every(q => q[0] < -40 || q[0] > 100 || q[1] < 20)) continue;
    // Long edges are cut so that they follow the projection.
    const rings = poly.map(r =>
      r.flatMap((a, i) => {
        const b = r[(i + 1) % r.length],
          n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1) || 1;
        return Array.from({ length: n }, (_, k) =>
          proj(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n),
        );
      }),
    );
    for (let y = 0; y < MH; y++) {
      const xs = [];
      for (const r of rings)
        for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
          const [ax, ay] = r[i],
            [bx, by] = r[j];
          if (ay > y + 0.5 !== by > y + 0.5) xs.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
        }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.max(0, Math.ceil(xs[i] - 0.5)); x < Math.min(MW, xs[i + 1] - 0.5); x++) {
          let v = OTHER;
          if (id === 'RUS' && x < 660 && y > 380) v = keys.indexOf('ambre') + 1;
          else if (own.length) {
            const [wx, wy] = own.length > 1 ? wob(x, y) : [x, y];
            let s = 1e12;
            for (const k of own) {
              const e = (seat[k][0] - wx) ** 2 + (seat[k][1] - wy) ** 2;
              if (e < s) {
                s = e;
                v = keys.indexOf(k) + 1;
              }
            }
          }
          grid[(y + 1) * W + x + 1] = v;
        }
    }
  }
}
// Tiny islands and detached crumbs disappear or join the neighbour they touch.
const seen = new Uint8Array(W * H);
for (let s = 0; s < W * H; s++)
  if (grid[s] && !seen[s]) {
    const v = grid[s],
      cells = [s],
      touch = {};
    seen[s] = 1;
    for (let i = 0; i < cells.length; i++)
      for (const d of [1, -1, W, -W]) {
        const n = cells[i] + d;
        if (grid[n] === v) {
          if (!seen[n]) {
            seen[n] = 1;
            cells.push(n);
          }
        } else touch[grid[n]] = (touch[grid[n]] || 0) + 1;
      }
    if (cells.length < 45) {
      delete touch[OTHER];
      const t = +Object.entries(touch).sort((a, b) => b[1] - a[1])[0]?.[0] || 0;
      for (const c of cells) grid[c] = t;
    }
  }
// Neighbours, and where their border lies.
const adj = {};
for (let y = 1; y < H - 1; y++)
  for (let x = 1; x < W - 1; x++)
    for (const d of [1, W]) {
      const a = grid[y * W + x],
        b = grid[y * W + x + d];
      if (a && b && a !== b && a < OTHER && b < OTHER) {
        const k = [keys[a - 1], keys[b - 1]].sort().join('-'),
          q = (adj[k] ||= [0, 0, 0]);
        q[0]++;
        q[1] += x;
        q[2] += y;
      }
    }
// Outlines: chains of cell edges between junctions, simplified once so that both sides stay identical.
const P = W + 1,
  edges = new Map(),
  cell = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : grid[y * W + x]),
  link = (a, b, l, r) => {
    if (!edges.has(a)) edges.set(a, []);
    edges.get(a).push({ to: b, l, r });
  };
for (let y = 0; y <= H; y++)
  for (let x = 0; x <= W; x++) {
    const p = y * P + x,
      a = cell(x, y),
      u = cell(x, y - 1),
      l = cell(x - 1, y);
    if (x < W && a !== u) {
      link(p, p + 1, u, a);
      link(p + 1, p, a, u);
    } // l = left of travel, r = right (y down)
    if (y < H && a !== l) {
      link(p, p + P, a, l);
      link(p + P, p, l, a);
    }
  }
const node = p => {
    const e = edges.get(p);
    return e.length !== 2 || new Set(e.flatMap(q => [q.l, q.r])).size > 2;
  },
  arcs = [],
  used = new Set(),
  xy = p => [(p % P) - 1, Math.floor(p / P) - 1];
function trace(p0, e) {
  const pts = [p0];
  let p = p0,
    q = e;
  for (;;) {
    used.add(p + '>' + q.to);
    used.add(q.to + '>' + p);
    pts.push(q.to);
    if (q.to === p0 || node(q.to)) break;
    const n = edges.get(q.to).find(k => k.to !== p);
    p = q.to;
    q = n;
  }
  arcs.push({ l: e.l, r: e.r, a: p0, b: pts.at(-1), pts: smooth(pts.map(xy)) });
}
function smooth(p) {
  // average then Douglas-Peucker
  const closed = p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1],
    n = p.length,
    m = p.map((q, i) => {
      if (i === 0 || i === n - 1) return q;
      let x = 0,
        y = 0,
        c = 0;
      for (let k = -2; k <= 2; k++) {
        const z = p[Math.max(0, Math.min(n - 1, i + k))];
        x += z[0];
        y += z[1];
        c++;
      }
      return [x / c, y / c];
    });
  const dp = (a, b) => {
    let s = 0,
      w = 0;
    const [ax, ay] = m[a],
      [bx, by] = m[b],
      L = Math.hypot(bx - ax, by - ay);
    for (let i = a + 1; i < b; i++) {
      const d = L
        ? Math.abs((bx - ax) * (ay - m[i][1]) - (ax - m[i][0]) * (by - ay)) / L
        : Math.hypot(m[i][0] - ax, m[i][1] - ay);
      if (d > s) {
        s = d;
        w = i;
      }
    }
    return s > 0.9 ? [...dp(a, w), ...dp(w, b).slice(1)] : [m[a], m[b]];
  };
  if (closed) {
    const h = n >> 1;
    return [...dp(0, h), ...dp(h, n - 1).slice(1)];
  }
  return dp(0, n - 1);
}
for (const [p, es] of edges) if (node(p)) for (const e of es) if (!used.has(p + '>' + e.to)) trace(p, e);
for (const [p, es] of edges) for (const e of es) if (!used.has(p + '>' + e.to)) trace(p, e);
const fmt = pts => {
  let s = '',
    x0 = 0,
    y0 = 0;
  pts.forEach(([x, y], i) => {
    const X = Math.round(x * 2),
      Y = Math.round(y * 2);
    s += i ? `l${(X - x0) / 2} ${(Y - y0) / 2}` : `M${X / 2} ${Y / 2}`;
    x0 = X;
    y0 = Y;
  });
  return s.replace(/ -/g, '-').replace(/([l ,-])0\./g, '$1.');
};
function shape(v) {
  const mine = arcs
    .filter(a => a.l === v || a.r === v)
    .map(a => (a.r === v ? { a: a.a, b: a.b, pts: a.pts } : { a: a.b, b: a.a, pts: [...a.pts].reverse() }));
  let d = '';
  while (mine.length) {
    const c = mine.pop();
    let pts = c.pts,
      end = c.b;
    while (end !== c.a) {
      const i = mine.findIndex(q => q.a === end);
      if (i < 0) {
        console.warn('open outline', v);
        break;
      }
      const q = mine.splice(i, 1)[0];
      pts = [...pts, ...q.pts.slice(1)];
      end = q.b;
    }
    d += fmt(pts.slice(0, -1)) + 'z';
  }
  return d;
}
const area = {};
for (const v of grid) area[v] = (area[v] || 0) + 1;
const out = {
  w: MW,
  h: MH,
  land: shape(OTHER),
  terr: Object.fromEntries(
    keys.map((k, i) => {
      const [name, city, , , group] = T[k];
      return [
        k,
        { name, city, group, x: Math.round(seat[k][0]), y: Math.round(seat[k][1]), d: shape(i + 1) },
      ];
    }),
  ),
  adj: Object.fromEntries(
    Object.entries(adj)
      .filter(([, q]) => q[0] > 5)
      .map(([k, q]) => [k, [Math.round(q[1] / q[0]), Math.round(q[2] / q[0])]]),
  ),
};
writeFileSync(
  new URL('../src/rules/map.js', import.meta.url),
  '// Generated by tools/makemap.mjs from Natural Earth (public domain).\nexport const MAP = ' +
    JSON.stringify(out) +
    ';\n',
);
console.log((JSON.stringify(out).length / 1024).toFixed(0) + ' KB', Object.keys(out.adj).join(' '));
console.log(keys.map((k, i) => k + ' ' + area[i + 1]).join(', '));
