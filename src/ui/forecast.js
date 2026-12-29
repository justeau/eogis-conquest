// ---- What the pointer proposes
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
function forecast(order) {
  const unit = battle.cur,
    target = order.target != null && unitById(order.target),
    loss = (x, e) =>
      e >= x.w
        ? 'destruction probable'
        : x.T.hp > 1
          ? roughly(Math.min(x.w, e)) + ' point(s) de vie sur ' + x.w
          : roughly(Math.min(x.w, e)) + ' perte(s) sur ' + count(x);
  if (order.t === 'cast') {
    const s = SPELLS[order.k];
    return `<p><b>${s.name}</b> sur ${target.T.name}${s.dice ? ` : ${loss(target, spellExp(target, s))}, sauvegarde ${saveText(spellSave(target, s))}` : ''}</p>
      <p class="sub">${s.text}</p>`;
  }
  if (order.t === 'move')
    return `<p><b>Déplacer</b> ${unit.T.name}</p>
      <p class="sub">${{ wood: 'Forêt : les tirs vous touchent moins bien.', hill: 'Colline : vous toucherez plus facilement une cible plus basse.' }[battle.terr[order.to]] || 'Se déplacer termine l’action de cette unité.'}</p>`;
  const steps = order.t === 'attack' ? pathTo(reachable, order.from).length - 1 : 0,
    attackProfile = profile(
      battle,
      unit,
      target,
      order.t === 'shoot' ? { ranged: true } : { from: order.from, steps },
    );
  let back = '',
    cost = 0;
  if (order.t === 'attack') {
    const pike =
        hasTrait(target, 'pikes') &&
        hasTrait(unit, 'charge') &&
        steps >= 3 &&
        !target.flee &&
        target.retal > 0,
      left = Math.max(0, target.w - attackProfile.exp);
    if (target.flee || !target.retal) back = 'Pas de riposte.';
    else {
      const replyProfile = profile(battle, target, unit, {
        retal: true,
        count: pike ? count(target) : Math.ceil(left / target.T.hp),
      });
      cost = Math.min(unit.w, replyProfile.exp) * costPerHp(unit);
      back = pike
        ? `Les piques frappent d’abord : ${loss(unit, replyProfile.exp)}.`
        : left
          ? `Riposte : ${loss(unit, replyProfile.exp)}.`
          : '';
    }
  }
  return `<p><b>${order.t === 'shoot' ? 'Tirer sur' : 'Attaquer'} ${target.T.name}</b> : ${loss(target, attackProfile.exp)}. ${back} ${verdict(Math.min(target.w, attackProfile.exp) * costPerHp(target), cost)}</p>
    <p class="sub">${plural(attackProfile.n, 'dé')}, touche sur ${attackProfile.hit}+, sauvegarde ${saveText(attackProfile.save)}${attackProfile.why.length ? ` (${attackProfile.why.join(', ')})` : ''}</p>`;
}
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
  if (order.t === 'move')
    return battle.terr[order.to] === 'hill'
      ? 'la colline aide à toucher les cibles plus basses.'
      : Math.min(...alive(battle, 1 - mySide).map(e => dist(e.pos, order.to))) <
          Math.min(...alive(battle, 1 - mySide).map(e => dist(e.pos, unit.pos)))
        ? 'rien de bon à attaquer maintenant. Rapprochez-vous sans trop vous exposer.'
        : 'cette case est moins exposée aux attaques adverses.';
  if (order.t === 'shoot') return 'un tir ne reçoit jamais de riposte, et cette cible est la plus rentable.';
  const steps = pathTo(reachable, order.from).length - 1,
    attackProfile = profile(battle, unit, target, { from: order.from, steps });
  return attackProfile.exp >= target.w
    ? 'vous pouvez détruire cette unité d’un coup.'
    : target.flee
      ? 'elle est en fuite et ne ripostera pas.'
      : attackProfile.charge
        ? 'vous avez l’élan pour charger.'
        : attackProfile.why.includes('tenaille')
          ? 'elle est déjà au contact d’une autre de vos unités, donc plus facile à toucher.'
          : !target.retal
            ? 'elle a déjà riposté ce tour-ci.'
            : target.T.r
              ? 'au contact, ces tireurs ne pourront plus tirer.'
              : 'c’est l’attaque la plus rentable à votre portée.';
}
const saveText = s => (s > 6 ? 'impossible' : 'sur ' + s + '+');
const sameOrder = (a, b) =>
  a && b && a.t === b.t && a.to === b.to && a.from === b.from && a.target === b.target && a.k === b.k;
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
      for (const e of alive(battle, 1 - mySide))
        if (
          canShoot(battle, battle.cur)
            ? dist(battle.cur.pos, e.pos) <= battle.cur.T.r.rng ||
              NEIGHBOURS[e.pos].some(n => reachable.has(n))
            : NEIGHBOURS[e.pos].some(n => reachable.has(n))
        )
          add(e.pos, 'foe', HEX - 4);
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
