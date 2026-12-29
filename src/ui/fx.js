// Particles drawn on a canvas laid over the board or the map. Positions are given in the units of the drawing below.
let calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const setCalm = v => {
  calm = v;
  document.body.classList.toggle('calm', v);
};
// Returns the tools to draw on this canvas: add, burst, volley, sky, scenery, wake, clear.
// It only redraws while something moves, to spare the battery.
function makeFx(box, frame) {
  // frame() gives { s, x, y }: scale and origin of the drawing in the box
  const cv = document.createElement('canvas'),
    g = cv.getContext('2d');
  cv.className = 'fx';
  box.append(cv);
  let P = [],
    weather = null,
    props = [],
    last = 0,
    id = 0,
    W = 0,
    H = 0,
    D = 1;
  const R = Math.random,
    pick = a => a[Math.floor(R() * a.length)];
  function size() {
    const b = box.getBoundingClientRect(),
      d = Math.min(1.5, devicePixelRatio || 1);
    if (b.width !== W || b.height !== H || d !== D) {
      W = b.width;
      H = b.height;
      D = d;
      cv.width = W * d;
      cv.height = H * d;
      cv.style.width = W + 'px';
      cv.style.height = H + 'px';
    }
  }
  const wake = () => {
    if (!id && cv.isConnected) {
      last = performance.now();
      id = requestAnimationFrame(loop);
    }
  };
  function loop(now) {
    if (!cv.isConnected) {
      id = 0;
      return;
    } // id stays set while drawing, so that a new particle never starts a second loop
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (box.offsetParent !== null && !document.hidden) {
      size();
      g.setTransform(D, 0, 0, D, 0, 0);
      g.clearRect(0, 0, W, H);
      const f = frame();
      if (weather && !calm) {
        g.save();
        if (f?.w) {
          g.beginPath();
          g.rect(f.x, f.y, f.w * f.s, f.h * f.s);
          g.clip();
        }
        fall(dt);
        g.restore();
      }
      if (f) {
        g.setTransform(D * f.s, 0, 0, D * f.s, D * f.x, D * f.y);
        for (const p of props) p(g, now / 1000, f);
        g.globalAlpha = 1;
        const now0 = P;
        P = [];
        const kept = now0.filter(p => step(p, dt));
        P = kept.concat(P);
        g.globalAlpha = 1;
      }
    }
    if (P.length || ((weather || props.length) && !calm)) id = requestAnimationFrame(loop);
    else {
      id = 0;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
    }
  }
  function step(p, dt) {
    if (p.wait > 0) {
      p.wait -= dt;
      return true;
    }
    p.t += dt;
    const k = p.t / p.life;
    if (k >= 1) {
      p.end?.();
      return false;
    }
    if (p.kind === 'shaft') {
      const q = k,
        x = p.x + (p.x2 - p.x) * q,
        y = p.y + (p.y2 - p.y) * q - Math.sin(q * Math.PI) * p.arc,
        a = Math.atan2(p.y2 - p.y - Math.cos(q * Math.PI) * Math.PI * p.arc, p.x2 - p.x);
      g.save();
      g.translate(x, y);
      g.rotate(a);
      if (p.fire) {
        g.fillStyle = '#ffb347';
        g.beginPath();
        g.ellipse(0, 0, 9, 5, 0, 0, 7);
        g.fill();
        g.fillStyle = '#fff0b0';
        g.beginPath();
        g.arc(2, 0, 3, 0, 7);
        g.fill();
        if (R() < 0.7)
          add({ kind: 'dot', x, y, vx: 0, vy: -20, life: 0.4, size: 4, color: '#ff6a1f', fade: 1 });
      } else {
        g.strokeStyle = '#4a2f18';
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(-13, 0);
        g.lineTo(5, 0);
        g.stroke();
        g.fillStyle = '#eef2f5';
        g.beginPath();
        g.moveTo(10, 0);
        g.lineTo(3, -3);
        g.lineTo(3, 3);
        g.fill();
      }
      g.restore();
      return true;
    }
    if (p.kind === 'ring') {
      g.globalAlpha = (1 - k) * 0.9;
      g.strokeStyle = p.color;
      g.lineWidth = p.size * (1 - k) + 1;
      g.beginPath();
      g.ellipse(p.x, p.y, p.r * k ** 0.5, p.r * 0.6 * k ** 0.5, 0, 0, 7);
      g.stroke();
      return true;
    }
    if (p.kind === 'beam') {
      g.globalAlpha = Math.sin(k * Math.PI);
      const w = p.size * (1 - k * 0.4),
        l = g.createLinearGradient(p.x - w, 0, p.x + w, 0);
      l.addColorStop(0, p.color + '00');
      l.addColorStop(0.5, '#ffffff');
      l.addColorStop(1, p.color + '00');
      g.fillStyle = l;
      g.fillRect(p.x - w, p.y - 700, w * 2, 700);
      return true;
    }
    if (p.kind === 'vine') {
      g.globalAlpha = k < 0.75 ? 1 : (1 - k) * 4;
      g.strokeStyle = p.color;
      g.lineWidth = 4;
      g.lineCap = 'round';
      const q = Math.min(1, k * 2.5);
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.quadraticCurveTo(p.x + p.vx, p.y - 26 * q, p.x + p.vx * 1.6 * q, p.y - 40 * q);
      g.stroke();
      return true;
    }
    p.vy += (p.grav || 0) * dt;
    p.vx *= 1 - (p.drag || 0) * dt;
    p.vy *= 1 - (p.drag || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    g.globalAlpha = p.fade ? (1 - k) * (p.alpha || 1) : k > 0.7 ? (1 - k) / 0.3 : 1;
    g.fillStyle = p.color;
    if (p.kind === 'spark') {
      g.strokeStyle = p.color;
      g.lineWidth = p.size;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
      g.stroke();
    } else if (p.kind === 'ember') {
      // glowing ember: soft halo and bright heart, drifting as it rises
      const x = p.x + Math.sin(p.t * p.spin + p.x) * 9,
        q = p.size * (1 - k * 0.5),
        a = Math.min(1, k * 8) * (1 - k) * (0.75 + 0.25 * Math.sin(p.t * 17 + p.x));
      g.save();
      g.globalCompositeOperation = 'lighter';
      const h = g.createRadialGradient(x, p.y, 0, x, p.y, q * 4.5);
      h.addColorStop(0, p.color);
      h.addColorStop(1, p.color + '00');
      g.globalAlpha = a * 0.55;
      g.fillStyle = h;
      g.fillRect(x - q * 4.5, p.y - q * 4.5, q * 9, q * 9);
      g.globalAlpha = a;
      g.fillStyle = '#fff3c4';
      g.beginPath();
      g.ellipse(x, p.y, q * 0.55, q * 0.9, 0, 0, 7);
      g.fill();
      g.restore();
    } else if (p.kind === 'chip') {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.t * p.spin);
      g.fillRect(-p.size, -p.size / 2, p.size * 2, p.size);
      g.restore();
    } else if (p.kind === 'star') {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.t * 3);
      g.fillRect(-p.size, -0.7, p.size * 2, 1.4);
      g.fillRect(-0.7, -p.size, 1.4, p.size * 2);
      g.restore();
    } else {
      g.beginPath();
      g.arc(p.x, p.y, p.size * (p.grow ? 1 + k * p.grow : 1 - k * 0.5), 0, 7);
      g.fill();
    }
    return true;
  }
  const add = p => {
    P.push({ t: 0, wait: 0, vx: 0, vy: 0, ...p });
    if (P.length > 700) P.shift();
    wake();
  };
  // Weather lives in screen space, so that it looks the same whatever the zoom.
  let drops = [];
  const SKY = {
    snow: [60, () => ({ vx: 14 + R() * 18, vy: 26 + R() * 30, s: 1 + R() * 2.2, c: '#ffffff', a: 0.85 })],
    rain: [70, () => ({ vx: -60, vy: 480 + R() * 160, s: 1, c: '#dcecf2', a: 0.4, line: 1 })],
    ash: [
      38,
      () => ({
        vx: 10 + R() * 22,
        vy: -(14 + R() * 30),
        s: 1 + R() * 1.8,
        c: pick(['#b9b2a6', '#8d877c', '#d9d0c8']),
        a: 0.8,
        w: 1,
      }),
    ],
    pollen: [
      26,
      () => ({ vx: 8 + R() * 10, vy: -4 + R() * 10, s: 1 + R() * 1.3, c: '#fff6c0', a: 0.75, w: 1 }),
    ],
    leaves: [
      16,
      () => ({
        vx: 22 + R() * 24,
        vy: 18 + R() * 22,
        s: 3 + R() * 2,
        c: pick(['#c98a2e', '#8fae3c', '#b85c2a']),
        a: 0.85,
        w: 1,
        leaf: 1,
      }),
    ],
    dust: [24, () => ({ vx: 50 + R() * 60, vy: -3 + R() * 6, s: 1 + R() * 1.5, c: '#f4e2b4', a: 0.55 })],
  };
  function fall(dt) {
    const [n, mk] = SKY[weather];
    while (drops.length < n) drops.push({ x: R() * W, y: R() * H, p: R() * 6, ...mk() });
    for (const d of drops) {
      d.p += dt * 2;
      d.x += (d.vx + (d.w ? Math.sin(d.p) * 16 : 0)) * dt;
      d.y += d.vy * dt;
      if (d.x > W + 9) d.x = -8;
      if (d.x < -9) d.x = W + 8;
      if (d.y > H + 9) d.y = -8;
      if (d.y < -9) d.y = H + 8;
      g.globalAlpha = d.a;
      g.fillStyle = g.strokeStyle = d.c;
      if (d.line) {
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(d.x, d.y);
        g.lineTo(d.x + 1.6, d.y - 13);
        g.stroke();
      } else if (d.leaf) {
        g.save();
        g.translate(d.x, d.y);
        g.rotate(d.p);
        g.beginPath();
        g.ellipse(0, 0, d.s, d.s * 0.45, 0, 0, 7);
        g.fill();
        g.restore();
      } else {
        g.beginPath();
        g.arc(d.x, d.y, d.s, 0, 7);
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }
  return {
    add,
    wake,
    sky(k) {
      weather = k;
      drops = [];
      wake();
    },
    scenery(list) {
      props = list;
      wake();
    },
    clear() {
      P = [];
    },
    burst(x, y, o) {
      for (let i = 0; i < (calm ? o.n / 3 : o.n); i++) {
        const a = o.up ? -Math.PI / 2 + (R() - 0.5) * (o.cone || 1.6) : R() * 6.283,
          v = o.v * (0.35 + R() * 0.65);
        add({
          kind: o.kind || 'dot',
          x: x + (R() - 0.5) * (o.w || 0),
          y: y + (R() - 0.5) * (o.w || 0) * 0.6,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: o.life * (0.6 + R() * 0.5),
          size: o.size * (0.6 + R() * 0.7),
          color: pick(o.color),
          grav: o.grav,
          drag: o.drag,
          grow: o.grow,
          fade: o.fade ?? 1,
          alpha: o.alpha,
          spin: (R() - 0.5) * 14,
          wait: (o.spread || 0) * R(),
        });
      }
    },
    volley(x, y, x2, y2, n, o = {}) {
      const life = Math.max(0.26, Math.hypot(x2 - x, y2 - y) / 950);
      for (let i = 0; i < n; i++)
        add({
          kind: 'shaft',
          x: x + (R() - 0.5) * 24,
          y: y - 14 + (R() - 0.5) * 14,
          x2: x2 + (R() - 0.5) * 34,
          y2: y2 - 8 + (R() - 0.5) * 20,
          arc: 34 + R() * 26,
          life,
          wait: R() * 0.16,
          fire: o.fire,
        });
      return (life + 0.12) * 1000;
    },
  };
}
