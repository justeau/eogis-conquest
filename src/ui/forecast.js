// ---- What the pointer proposes
// The order that a tap at this place would give. An attack comes from the free side nearest to the pointer.
function orderAt(i, px, py) {
  if (i == null || !isMyTurn()) return null;
  const unit = battle.cur,
    t = unitAt(battle, i);
  if (spell)
    return t && spellTargets(battle, mySide, spell).includes(t)
      ? { t: 'cast', k: spell, target: t.id }
      : null;
  if (t && t.side !== mySide) {
    if (canShoot(battle, unit)) {
      if (dist(unit.pos, i) <= unit.T.r.rng) return { t: 'shoot', target: t.id };
    }
    const from = NEIGHBOURS[i]
      .filter(n => reachable.has(n))
      .sort((a, b) => Math.hypot(hexX(a) - px, hexY(a) - py) - Math.hypot(hexX(b) - px, hexY(b) - py))[0];
    return from == null ? null : { t: 'attack', from, target: t.id };
  }
  return !t && reachable.has(i) ? { t: 'move', to: i } : null;
}
// The text shown before the player confirms: likely losses on both sides, and whether the exchange is a good one.
function forecast(order) {
  const unit = battle.cur,
    target = order.target != null && unitById(order.target);
  if (order.t === 'cast') return spellForecast(SPELLS[order.k], target);
  if (order.t === 'move') {
    const ground = {
      wood: 'Forêt : les tirs vous touchent moins bien.',
      hill: 'Colline : vous toucherez plus facilement une cible plus basse.',
    }[battle.terr[order.to]];
    return `<p><b>Déplacer</b> ${unit.T.name}</p>
      <p class="sub">${ground || 'Se déplacer termine l’action de cette unité.'}</p>`;
  }
  const isShot = order.t === 'shoot',
    steps = isShot ? 0 : pathTo(reachable, order.from).length - 1,
    attack = profile(battle, unit, target, isShot ? { ranged: true } : { from: order.from, steps }),
    reply = isShot ? { text: '', cost: 0 } : replyForecast(unit, target, attack, steps),
    benefit = Math.min(target.w, attack.exp) * costPerHp(target),
    why = attack.why.length ? ` (${attack.why.join(', ')})` : '';
  return `<p><b>${isShot ? 'Tirer sur' : 'Attaquer'} ${target.T.name}</b> : ${likelyLoss(target, attack.exp)}. ${reply.text} ${verdict(benefit, reply.cost)}</p>
    <p class="sub">${plural(attack.n, 'dé')}, touche sur ${attack.hit}+, sauvegarde ${saveText(attack.save)}${why}</p>`;
}
// Losses are counted in fighters, or in hit points for creatures that have several.
function likelyLoss(unit, expected) {
  if (expected >= unit.w) return 'destruction probable';
  if (unit.T.hp > 1) return `${roughly(expected)} point(s) de vie sur ${unit.w}`;
  return `${roughly(expected)} perte(s) sur ${count(unit)}`;
}
function spellForecast(spell, target) {
  let effects = '';
  if (spell.dice)
    effects = ` : ${likelyLoss(target, spellExp(target, spell))}, sauvegarde ${saveText(spellSave(target, spell))}`;
  return `<p><b>${spell.name}</b> sur ${target.T.name}${effects}</p>
    <p class="sub">${spell.text}</p>`;
}
// What the target will strike back with. Pikes facing a charge strike first, so with all their fighters.
function replyForecast(unit, target, attack, steps) {
  if (target.flee || !target.retal) return { text: 'Pas de riposte.', cost: 0 };
  const pikes = hasTrait(target, 'pikes') && hasTrait(unit, 'charge') && steps >= 3,
    left = Math.max(0, target.w - attack.exp),
    reply = profile(battle, target, unit, {
      retal: true,
      count: pikes ? count(target) : Math.ceil(left / target.T.hp),
    }),
    loss = likelyLoss(unit, reply.exp);
  let text = '';
  if (pikes) text = `Les piques frappent d’abord : ${loss}.`;
  else if (left) text = `Riposte : ${loss}.`;
  return { text, cost: Math.min(unit.w, reply.exp) * costPerHp(unit) };
}
// Compares the value of what is likely gained and lost.
const verdict = (g, c) =>
  g < 6 && g > c
    ? '<em>Peu d’effet</em>'
    : g > c * 1.5
      ? '<em class="yes">Bon échange</em>'
      : g < c * 0.8
        ? '<em class="bad">Mauvais échange</em>'
        : '<em>Échange équilibré</em>';
// Says in plain words why the computer would do this.
function explainOrder(order) {
  const unit = battle.cur,
    target = order.target != null && unitById(order.target);
  if (order.t === 'cast') return 'c’est le sort le plus utile en ce moment.';
  if (order.t === 'defend') return 'rien de bon à portée. Tenez la position et laissez venir l’ennemi.';
  if (order.t === 'move') {
    if (battle.terr[order.to] === 'hill') return 'la colline aide à toucher les cibles plus basses.';
    const nearestEnemy = hex => Math.min(...alive(battle, 1 - mySide).map(e => dist(e.pos, hex)));
    return nearestEnemy(order.to) < nearestEnemy(unit.pos)
      ? 'rien de bon à attaquer maintenant. Rapprochez-vous sans trop vous exposer.'
      : 'cette case est moins exposée aux attaques adverses.';
  }
  if (order.t === 'shoot') return 'un tir ne reçoit jamais de riposte, et cette cible est la plus rentable.';
  const steps = pathTo(reachable, order.from).length - 1,
    attack = profile(battle, unit, target, { from: order.from, steps });
  if (attack.exp >= target.w) return 'vous pouvez détruire cette unité d’un coup.';
  if (target.flee) return 'elle est en fuite et ne ripostera pas.';
  if (attack.charge) return 'vous avez l’élan pour charger.';
  // 'tenaille' is one of the reasons listed by profile() in rules/engine.js.
  if (attack.why.includes('tenaille'))
    return 'elle est déjà au contact d’une autre de vos unités, donc plus facile à toucher.';
  if (!target.retal) return 'elle a déjà riposté ce tour-ci.';
  if (target.T.r) return 'au contact, ces tireurs ne pourront plus tirer.';
  return 'c’est l’attaque la plus rentable à votre portée.';
}
const saveText = s => (s > 6 ? 'impossible' : 'sur ' + s + '+');
const sameOrder = (a, b) =>
  a && b && a.t === b.t && a.to === b.to && a.from === b.from && a.target === b.target && a.k === b.k;
// Colours the hexes that can be used, and shows the forecast of the order being pointed at.
function drawHighlights(order) {
  const p = [],
    add = (i, c, r = HEX - 2) => p.push(`<path class="${c}" d="${hexPath(i, r)}"/>`);
  if (phase === 'deploy') {
    for (let i = 0; i < COLS * ROWS; i++) if (canDeployOn(i)) add(i, 'can');
    if (pickedUnit != null) {
      add(unitById(pickedUnit).pos, 'cur');
      add(unitById(pickedUnit).pos, 'cur2');
    }
  }
  if (battle.cur && phase === 'play') {
    add(battle.cur.pos, 'cur');
    add(battle.cur.pos, 'cur2');
  }
  if (isMyTurn()) {
    if (spell) for (const unit of spellTargets(battle, mySide, spell)) add(unit.pos, 'foe', HEX - 4);
    else {
      for (const i of reachable.keys()) if (i !== battle.cur.pos) add(i, 'can');
      const inRange = e => canShoot(battle, battle.cur) && dist(battle.cur.pos, e.pos) <= battle.cur.T.r.rng,
        inContact = e => NEIGHBOURS[e.pos].some(n => reachable.has(n));
      for (const e of alive(battle, 1 - mySide)) if (inRange(e) || inContact(e)) add(e.pos, 'foe', HEX - 4);
    }
    if (order) {
      if (order.target != null) {
        add(unitById(order.target).pos, 'aim', HEX - 4);
        if (order.t === 'cast' && SPELLS[order.k].blast)
          NEIGHBOURS[unitById(order.target).pos].forEach(n => add(n, 'go'));
      }
      const to = order.to ?? order.from;
      if (to != null) {
        add(to, 'go');
        const w = pathTo(reachable, to);
        if (w.length > 1) p.push(`<path class="way" d="M${w.map(i => hexX(i) + ' ' + hexY(i)).join('L')}"/>`);
      }
      setTray(forecast(order));
    } else if (mustConfirm) mustConfirm = false;
    if (order) {
      /* forecast shown */
    } else if (spell)
      setTray(
        `<p><b>${SPELLS[spell].name}</b> : choisissez ${SPELLS[spell].on === 'ally' ? 'une unité alliée' : 'une cible'}.</p>
          <p class="sub">${SPELLS[spell].text} Échap pour annuler.</p>`,
      );
    else
      setTray(
        `<p><b>À vous de jouer : ${battle.cur.T.name}</b></p>
          <p class="sub">Fort contre ${ADVICE[battle.cur.T.k][1]} Faible contre ${ADVICE[battle.cur.T.k][2]}</p>`,
      );
  }
  $('hl').innerHTML = p.join('');
}
const canDeployOn = i => col(i) <= 1 && !blocked(battle, i);
