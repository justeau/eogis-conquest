// ---- Pointer: one finger moves the map, two fingers zoom, a short tap selects
{
  const P = new Map();
  let moved = 0,
    gap = 0;
  $('map').addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 1) moved = 0;
    else moved = 99;
    gap = 0;
  });
  addEventListener('pointermove', e => {
    if (!P.has(e.pointerId) || !view) return;
    const o = P.get(e.pointerId),
      s = view.w / $('map').clientWidth,
      dx = e.clientX - o[0],
      dy = e.clientY - o[1];
    moved += Math.hypot(dx, dy);
    P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) {
      const [a, b] = [...P.values()],
        g = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap) view.w *= gap / g;
      gap = g;
    }
    if (moved > 8) {
      view.x -= (dx * s) / P.size;
      view.y -= (dy * s) / P.size;
      setView();
    }
  });
  const up = e => {
    if (!P.delete(e.pointerId)) return;
    gap = 0;
    if (e.type === 'pointerup' && moved <= 8 && !P.size)
      pickLand(document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-k]')?.dataset.k);
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  $('map').addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      view.w *= e.deltaY > 0 ? 1.15 : 0.87;
      setView();
    },
    { passive: false },
  );
  $('map').addEventListener('click', e => {
    const b = e.target.closest('[data-z]');
    if (b) {
      view.w *= +b.dataset.z;
      setView();
    }
  });
  addEventListener('resize', () => {
    if (campaign && !$('conquest').hidden) setView();
  });
}
