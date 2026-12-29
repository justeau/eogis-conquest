// ---- Pointer and keyboard
// The nearest hex, with the position of the pointer in the units of the drawing.
function hexUnderPointer(ev) {
  const svg = $('field'),
    p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
  let b = null,
    s = HEX * HEX;
  for (let i = 0; i < COLS * ROWS; i++)
    if (battle.terr[i] !== 'void') {
      const k = (hexX(i) - p.x) ** 2 + (hexY(i) - p.y) ** 2;
      if (k < s) {
        s = k;
        b = i;
      }
    }
  return [b, p.x, p.y];
}
$('board').addEventListener('pointermove', ev => {
  if (!battle || ev.pointerType === 'touch') return;
  const [i, x, y] = hexUnderPointer(ev),
    order = orderAt(i, x, y);
  if (i !== hover) {
    hover = i;
    drawCard();
  }
  if (!waiting && !mustConfirm && (!sameOrder(order, pendingOrder) || !order !== !pendingOrder)) {
    pendingOrder = order;
    drawHighlights(order);
  }
  $('board').style.cursor =
    order || (phase === 'deploy' && i != null && canDeployOn(i)) ? 'pointer' : 'default';
});
$('board').addEventListener('pointerleave', ev => {
  if (!battle || ev.pointerType === 'touch') return;
  hover = null;
  if (pendingOrder && !mustConfirm) {
    pendingOrder = null;
    drawHighlights();
  }
  drawCard();
});
$('board').addEventListener('click', ev => {
  if (!battle) return;
  if (waiting) {
    waiting();
    return;
  }
  const [i, x, y] = hexUnderPointer(ev);
  if (i == null) return;
  if (phase === 'deploy') {
    const t = unitAt(battle, i);
    if (pickedUnit == null) {
      if (t?.side === mySide) pickedUnit = t.id;
    } else if (canDeployOn(i)) {
      const unit = unitById(pickedUnit);
      if (t && t !== unit) {
        t.pos = unit.pos;
        placeToken(t, t.pos);
      }
      unit.pos = i;
      placeToken(unit, i);
      pickedUnit = null;
    } else pickedUnit = null;
    drawCard();
    drawHighlights();
    return;
  }
  const order = orderAt(i, x, y);
  hover = i;
  drawCard();
  // On a touch screen the first tap shows the forecast, the second one confirms.
  if (ev.pointerType === 'touch' && order && !sameOrder(order, pendingOrder)) {
    pendingOrder = order;
    mustConfirm = true;
    drawHighlights(order);
    drawActions();
    return;
  }
  if (order) {
    giveOrder(order);
    return;
  }
  pendingOrder = null;
  mustConfirm = false;
  drawActions();
  drawHighlights();
  const t = unitAt(battle, i);
  if (t && t !== battle.cur && !busy)
    setTray(
      `<p><b>${t.T.name}</b>${t.side === mySide ? '' : isMyTurn() && !spell ? ', hors de portée' : ''}</p>
        <p class="sub">Fort contre ${ADVICE[t.T.k][1]} Faible contre ${ADVICE[t.T.k][2]}</p>`,
    );
});
$('actions').addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (!b) return;
  const a = b.dataset.a;
  if (a === 'next') waiting?.();
  else if (a === 'ok') {
    if (pendingOrder) giveOrder(pendingOrder);
  } else if (a === 'cancel') {
    pendingOrder = spell = null;
    mustConfirm = false;
    drawActions();
    drawHighlights();
  } else if (a === 'magic' || a === 'fold') {
    magicOpen = a === 'magic';
    spell = pendingOrder = null;
    drawActions();
    drawHighlights();
  } else if (a === 'advise') {
    const s = pickSpell(battle),
      order = s ? { t: 'cast', k: s.k, target: s.id } : options(battle)[0].A;
    spell = null;
    pendingOrder = order;
    mustConfirm = true;
    drawHighlights(order.t === 'defend' ? null : order);
    mustConfirm = true;
    pendingOrder = order;
    $('tray').insertAdjacentHTML(
      order.t === 'defend' ? 'afterbegin' : 'beforeend',
      `<p class="tip"><b>${order.t === 'defend' ? 'Conseil, défendre' : 'Conseil'}</b> : ${explainOrder(order)}</p>`,
    );
    drawActions();
  } else if (b.dataset.s) {
    spell = spell === b.dataset.s ? null : b.dataset.s;
    pendingOrder = null;
    mustConfirm = false;
    drawActions();
    drawHighlights();
  } else if (b.dataset.a === 'go') {
    phase = 'play';
    pickedUnit = null;
    versus().then(ok => ok && playEvents(advance(battle)));
    busy = true;
    drawPanels();
    drawHighlights();
  } else if (isMyTurn()) giveOrder({ t: b.dataset.a });
});
addEventListener('keydown', ev => {
  if (
    document.body.classList.contains('conquest') ||
    document.querySelector('dialog[open]') ||
    ev.ctrlKey ||
    ev.metaKey ||
    ev.altKey ||
    !battle
  )
    return;
  const k = ev.key.toLowerCase();
  if (waiting && (k === 'enter' || k === ' ')) {
    ev.preventDefault();
    waiting();
    return;
  }
  if (k === 'escape' && (spell || mustConfirm)) {
    spell = pendingOrder = null;
    mustConfirm = false;
    drawActions();
    drawHighlights();
  }
  if (isMyTurn() && k === 'w' && !battle.cur.wait) giveOrder({ t: 'wait' });
  if (isMyTurn() && k === 'd') giveOrder({ t: 'defend' });
});
// 'step' waits for a tap after each result; 1, 2 and 4 are speeds.
const setPace = v => {
  pace = v;
  store.set('pace', pace);
  showPace();
  if (pace !== 'step') waiting?.();
};
$('b-speed').onclick = () => setPace({ step: '1', 1: '2', 2: '4', 4: 'step' }[pace]);
const showPace = () => {
  $('b-speed').textContent = { step: 'Pas à pas', 1: 'Normal', 2: 'Rapide', 4: 'Très rapide' }[pace];
};
showPace();
$('b-auto').onclick = () => {
  auto = !auto;
  $('b-auto').setAttribute('aria-pressed', auto);
  if (auto) waiting?.();
  if (battle && phase === 'play' && !busy) nextTurn();
};
