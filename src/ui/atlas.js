// The painted map of Europe: sea, lands, woods and mountains put together once into a single picture.
const PAINTED = !!(ART['fond-carte-mer'] && ART['fond-carte-terre']),
  AX = 220,
  AY = 120;
const GROUND = {
  nord: ['neige', 0.75],
  levant: ['neige', 0.35],
  hispanies: ['desert', 0.65],
  orient: ['desert', 0.75],
  italies: ['desert', 0.35],
  balkans: ['cendres', 0.3],
  gaules: ['prairie', 0.4],
  iles: ['pluie', 0.35],
  germanies: ['foret', 0.35],
  marches: ['foret', 0.25],
};
let done = null;
const paintMap = (bits, peaks) =>
  (done ||= (async () => {
    await Promise.all(
      Object.entries(ART)
        .filter(([k]) => /^(fond-(?!menu)|decor-|carte-)/.test(k))
        .map(([, a]) => a.im.decode().catch(() => {})),
    );
    const Q = 1.8,
      cv = document.createElement('canvas'),
      g = cv.getContext('2d');
    cv.width = (MAP.w + 2 * AX) * Q;
    cv.height = (MAP.h + 2 * AY) * Q;
    g.scale(Q, Q);
    g.translate(AX, AY);
    // The picture and its mirror images make one tile, so that the joints do not show; one opaque pattern, so that they do not double up when transparent.
    const tiles = {},
      spread = (a, size, o = 1) => {
        const p = (tiles[a.src] ||= (() => {
          const t = document.createElement('canvas'),
            c = t.getContext('2d'),
            w = 600,
            h = Math.round((w * a.h) / a.w);
          t.width = 2 * w;
          t.height = 2 * h;
          for (const i of [0, 1])
            for (const j of [0, 1]) {
              c.setTransform(i ? -1 : 1, 0, 0, j ? -1 : 1, i ? 2 * w : 0, j ? 2 * h : 0);
              c.drawImage(a.im, 0, 0, w, h);
            }
          return g.createPattern(t, 'repeat');
        })());
        p.setTransform(new DOMMatrix().scale(size / 600));
        g.globalAlpha = o;
        g.fillStyle = p;
        g.fillRect(-AX, -AY, MAP.w + 2 * AX, MAP.h + 2 * AY);
        g.globalAlpha = 1;
      };
    const terr = Object.values(MAP.terr).map(t => [t, new Path2D(t.d)]),
      far = new Path2D(MAP.land),
      all = new Path2D();
    all.addPath(far);
    for (const [, p] of terr) all.addPath(p);
    spread(ART['fond-carte-mer'], 420);
    g.fillStyle = '#123f5266';
    g.fillRect(-AX, -AY, MAP.w + 2 * AX, MAP.h + 2 * AY);
    g.lineJoin = 'round';
    for (const [w, c] of [
      [52, '#7fd0cf1c'],
      [34, '#8fdcd622'],
      [18, '#b9efe333'],
      [7, '#f3fff466'],
    ]) {
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke(all);
    }
    g.save();
    g.clip(far);
    spread(ART['fond-carte-terre'], 330);
    g.fillStyle = '#3d3a2e8c';
    g.fillRect(-AX, -AY, MAP.w + 2 * AX, MAP.h + 2 * AY);
    g.restore();
    for (const [t, p] of terr) {
      g.save();
      g.clip(p);
      spread(ART['fond-carte-terre'], 330);
      const [k, o] = GROUND[t.group] || [],
        a = ART['fond-' + k];
      if (a) spread(a, 300, o);
      g.globalCompositeOperation = 'soft-light';
      g.fillStyle = '#ffe7a8b0';
      g.fillRect(-AX, -AY, MAP.w + 2 * AX, MAP.h + 2 * AY);
      g.globalCompositeOperation = 'source-over';
      for (const [w, c] of [
        [16, '#3a24101a'],
        [9, '#3a241026'],
        [4, '#3a241040'],
      ]) {
        g.lineWidth = w;
        g.strokeStyle = c;
        g.stroke(p);
      }
      g.restore();
    }
    g.lineWidth = 1.6;
    g.strokeStyle = '#2a1a0e';
    g.stroke(all);
    const PIC = {
      fir: ['carte-sapins', 25],
      oak: ['carte-chenes', 22],
      hill: ['decor-colline', 13],
      peak: ['carte-montagne', 40],
    };
    for (const [x, y, k] of [...bits, ...peaks.map(m => [m[0], m[1] + 8, 'peak'])].sort(
      (a, b) => a[1] - b[1],
    )) {
      const [n, h] = PIC[k],
        a = ART[n];
      if (!a) continue;
      const s = (h / a.h) * (k === 'peak' ? 1 : 0.85 + ((x * 7) % 10) / 32);
      g.fillStyle = '#1a120830';
      g.beginPath();
      g.ellipse(x + 2, y + 3, a.w * s * 0.45, h * 0.13, 0, 0, 7);
      g.fill();
      g.drawImage(a.im, x - (a.w * s) / 2, y + 5 - a.h * s, a.w * s, a.h * s);
    }
    // The known world ends in mist.
    for (const [x0, y0, x1, y1] of [
      [MAP.w - 45, 0, MAP.w + 12, 0],
      [20, 0, -40, 0],
      [0, 20, 0, -40],
      [0, MAP.h - 25, 0, MAP.h + 30],
    ]) {
      const f = g.createLinearGradient(x0, y0, x1, y1);
      f.addColorStop(0, '#14252c00');
      f.addColorStop(1, '#14252c');
      g.fillStyle = f;
      g.fillRect(-AX, -AY, MAP.w + 2 * AX, MAP.h + 2 * AY);
    }
    return URL.createObjectURL(await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.88)));
  })());
