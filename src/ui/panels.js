// ---- Panels
function addLog(t, cls = '') {
  const l = document.createElement('li');
  l.className = cls;
  l.textContent = t;
  $('log').prepend(l);
}
function drawPanels() {
  battle.heroes.forEach((h, s) => {
    const F = FACTIONS[h.f];
    $('h' + s).innerHTML =
      `${blason(h.f)}<div><strong>${heroName(s)}</strong><small class="t">${h.name ? '' : F.title + ', '}${F.short}</small>${h.max ? `<small class="mana">${glyph('icone-magie', 'points de magie')} ${h.mana}/${h.max}</small>` : ''}</div>`;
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
  $('card').innerHTML = `<div class="portrait">${mini(type.k, factionOf(unit))}</div>
      <h3>${type.name}</h3>
      <p class="who">${unit.side === mySide ? 'Votre armée' : 'Armée adverse'}, ${type.n === 1 ? 'créature seule' : `${count(unit)} sur ${type.n}`}</p>${advice(type.k)}<dl>
      <dt>Points de vie</dt>
      <dd>${unit.w}/${maxHp(unit)}</dd>
      <dt>Corps à corps</dt>
      <dd>${type.a} att. à ${type.hit}+</dd>${
        type.ap || type.dmg > 1
          ? `<dt>Perforation, dégâts</dt>
      <dd>−${type.ap}, ${type.dmg}</dd>`
          : ''
      }${
        ranged
          ? `<dt>Tir, portée ${ranged.rng}</dt>
      <dd>${ranged.a} tir à ${ranged.hit}+${ranged.ap ? `, −${ranged.ap}` : ''}</dd>`
          : ''
      }<dt>Sauvegarde</dt>
      <dd>${type.save}+</dd>
      <dt>Mouvement</dt>
      <dd>${type.mv}</dd>
      <dt>Initiative</dt>
      <dd>${type.init}</dd>
      <dt>Moral</dt>
      <dd>${type.ld}</dd>
      </dl>${type.tr.map(t => `<p><b>${TRAITS[t][0]}.</b> ${TRAITS[t][1]}</p>`).join('')}${effects.length ? `<p><b>En cours :</b> ${effects.join(', ')}</p>` : ''}`;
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
  const hero = battle.heroes[mySide],
    fold = smallScreen.matches && !magicOpen,
    can = isMyTurn() ? '' : 'disabled';
  const spells = !hero.max
    ? ''
    : fold
      ? `<button data-a="magic" ${isMyTurn() && !hero.cast ? '' : 'disabled'}>${glyph('icone-magie', 'Magie')}Magie<b>${hero.mana}</b></button>`
      : (smallScreen.matches ? '<button data-a="fold" aria-label="Fermer la magie">✕</button>' : '') +
        FACTIONS[battle.heroes[mySide].f].spells
          .map(
            k =>
              `<button class="spell" data-s="${k}" title="${SPELLS[k].text}" aria-pressed="${spell === k}" ${isMyTurn() && castable(battle, mySide, k) && spellTargets(battle, mySide, k).length ? '' : 'disabled'}>${SPELLS[k].name}<b>${SPELLS[k].mana}</b></button>`,
          )
          .join('');
  el.innerHTML =
    spells +
    (smallScreen.matches && magicOpen && hero.max
      ? ''
      : `<span class="gap"></span><button data-a="advise" title="Propose une action et l’explique" ${can}>Conseil</button><button data-a="wait" title="Agir plus tard dans le tour (W)" ${isMyTurn() && !battle.cur.wait ? '' : 'disabled'}>Attendre</button><button data-a="defend" title="Rester sur place, +1 en sauvegarde (D)" ${can}>Défendre</button>`);
}
function setTray(html) {
  $('tray').innerHTML = html;
}
