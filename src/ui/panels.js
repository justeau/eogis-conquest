// ---- Panels
function addLog(t, cls = '') {
  const l = document.createElement('li');
  l.className = cls;
  l.textContent = t;
  $('log').prepend(l);
}
function drawPanels() {
  battle.heroes.forEach((hero, s) => {
    const faction = FACTIONS[hero.f],
      mana = `<small class="mana">${glyph('icone-magie', 'points de magie')} ${hero.mana}/${hero.max}</small>`;
    $('h' + s).innerHTML = `${blason(hero.f)}<div>
      <strong>${heroName(s)}</strong>
      <small class="t">${hero.name ? '' : faction.title + ', '}${faction.short}</small>
      ${hero.max ? mana : ''}
    </div>`;
  });
  $('round').textContent =
    phase === 'deploy' ? 'Déploiement' : `Tour ${Math.min(battle.round, LAST_ROUND)} sur ${LAST_ROUND}`;
  $('coach').hidden = !currentLesson;
  if (currentLesson)
    $('coach').innerHTML =
      `<b>${LESSONS.indexOf(currentLesson) + 1}. ${currentLesson.name}</b> ${coachText || currentLesson.intro}`;
  $('queue').innerHTML = (phase === 'play' ? queue(battle) : [])
    .map(unit => `<li style="${colors(factionOf(unit))}" title="${unit.T.name}">${icon(unit.T.k)}</li>`)
    .join('');
  drawCard();
  drawActions();
}
const advice = k =>
  `<p class="adv"><b>${ADVICE[k][0]}.</b> Fort contre ${ADVICE[k][1]} Faible contre ${ADVICE[k][2]}</p>`;
function drawCard() {
  const unit =
    (hover != null && unitAt(battle, hover)) || (pickedUnit != null && unitById(pickedUnit)) || battle.cur;
  if (!unit) {
    $('card').innerHTML = '';
    return;
  }
  const type = unit.T,
    ranged = type.r,
    effects = [
      ...unit.fx.map(f => SPELLS[f.k].name),
      ...(unit.def ? ['En défense (+1 en sauvegarde)'] : []),
      ...(unit.flee ? ['En fuite'] : []),
    ];
  // Two columns, name and value. Armour piercing and shooting are only listed for units that have them.
  const stats = [
    ['Points de vie', `${unit.w}/${maxHp(unit)}`],
    ['Corps à corps', `${type.a} att. à ${type.hit}+`],
    (type.ap || type.dmg > 1) && ['Perforation, dégâts', `−${type.ap}, ${type.dmg}`],
    ranged && [
      `Tir, portée ${ranged.rng}`,
      `${ranged.a} tir à ${ranged.hit}+${ranged.ap ? `, −${ranged.ap}` : ''}`,
    ],
    ['Sauvegarde', `${type.save}+`],
    ['Mouvement', type.mv],
    ['Initiative', type.init],
    ['Moral', type.ld],
  ];
  const line = ([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`,
    trait = t => `<p><b>${TRAITS[t][0]}.</b> ${TRAITS[t][1]}</p>`,
    size = type.n === 1 ? 'créature seule' : `${count(unit)} sur ${type.n}`;
  $('card').innerHTML = `<div class="portrait">${mini(type.k, factionOf(unit))}</div>
    <h3>${type.name}</h3>
    <p class="who">${unit.side === mySide ? 'Votre armée' : 'Armée adverse'}, ${size}</p>
    ${advice(type.k)}
    <dl>${stats.filter(Boolean).map(line).join('')}</dl>
    ${type.tr.map(trait).join('')}
    ${effects.length ? `<p><b>En cours :</b> ${effects.join(', ')}</p>` : ''}`;
}
const isMyTurn = () => phase === 'play' && !busy && !auto && battle.cur?.side === mySide;
function drawActions() {
  const el = $('actions');
  if (phase === 'deploy') {
    el.innerHTML = '<button class="main" data-a="go">Commencer la bataille</button>';
    return;
  }
  if (phase !== 'play') {
    el.innerHTML = '';
    return;
  }
  if (waiting) {
    el.innerHTML = '<button class="main wide" data-a="next">Continuer</button>';
    return;
  }
  if (mustConfirm && pendingOrder) {
    el.innerHTML =
      '<button class="main wide" data-a="ok">Confirmer</button><button data-a="cancel">Annuler</button>';
    return;
  }
  // On a phone the spells do not fit beside the other buttons: a Magic button opens and closes them.
  const hero = battle.heroes[mySide],
    isPhone = smallScreen.matches,
    off = allowed => (allowed ? '' : 'disabled');
  const spellButton = k => {
    const usable = isMyTurn() && castable(battle, mySide, k) && spellTargets(battle, mySide, k).length > 0;
    return `<button class="spell" data-s="${k}" title="${SPELLS[k].text}" aria-pressed="${spell === k}" ${off(usable)}>${SPELLS[k].name}<b>${SPELLS[k].mana}</b></button>`;
  };
  let spells = '';
  if (hero.max && isPhone && !magicOpen)
    spells = `<button data-a="magic" ${off(isMyTurn() && !hero.cast)}>${glyph('icone-magie', 'Magie')}Magie<b>${hero.mana}</b></button>`;
  else if (hero.max) {
    if (isPhone) spells = '<button data-a="fold" aria-label="Fermer la magie">✕</button>';
    spells += FACTIONS[hero.f].spells.map(spellButton).join('');
  }
  const orders = `<span class="gap"></span>
    <button data-a="advise" title="Propose une action et l’explique" ${off(isMyTurn())}>Conseil</button>
    <button data-a="wait" title="Agir plus tard dans le tour (W)" ${off(isMyTurn() && !battle.cur.wait)}>Attendre</button>
    <button data-a="defend" title="Rester sur place, +1 en sauvegarde (D)" ${off(isMyTurn())}>Défendre</button>`;
  el.innerHTML = spells + (isPhone && magicOpen && hero.max ? '' : orders);
}
function setTray(html) {
  $('tray').innerHTML = html;
}
