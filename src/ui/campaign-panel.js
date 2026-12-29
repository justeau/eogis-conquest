const heroCard = hero => {
  const own = hero.f === campaign.me;
  const movesLeft = hero.mv
    ? plural(hero.mv, 'déplacement') + (hero.mv > 1 ? ' restants' : ' restant')
    : 'plus de déplacement cette semaine';
  const skill = ([k, n]) =>
    `<p><b>${SKILLS[k][0]}${n > 1 ? ' ' + n : ''}.</b> ${SKILLS[k][1]}${n > 1 ? ', ' + n + ' fois' : ''}.</p>`;
  const artefact = k => `<p><b>${ARTS[k][0]}.</b> ${ARTS[k][1]}.</p>`;
  return `<h4 class="who"><svg viewBox="-30 -62 62 66" aria-hidden="true">${lordFigure(hero.f)}</svg>${hero.name}</h4>
    <p class="sub">Niveau ${hero.lvl}, ${hero.xp} sur ${xpFor(hero.lvl)} d’expérience${own ? `, ${movesLeft}` : ''}</p>
    ${armyIcons(own ? list(hero) : [])}
    ${Object.entries(hero.sk).map(skill).join('')}
    ${hero.arts.map(artefact).join('')}`;
};
// The hero who would act on the selected land: the chosen one if possible, else any that can.
function heroFor(k) {
  if (chosenHero && chosenHero.at && moves(campaign, chosenHero).has(k)) return chosenHero;
  return lords(campaign, campaign.me).find(hero => moves(campaign, hero).has(k)) || null;
}
// The panel about the selected land: who holds it, what can be done now, who defends it.
function drawPanel() {
  const el = $('panel'),
    tip = panelNote ? `<p class="note">${panelNote}</p>` : '';
  if (!selectedLand) {
    el.innerHTML = tip || '<p>Touchez un territoire pour voir ce qu’il contient.</p>';
    return;
  }
  const key = selectedLand,
    land = campaign.terr[key],
    heroHere = lordAt(campaign, key),
    isMine = land.o === campaign.me,
    group = landInfo(key).group,
    all = Object.keys(MAP.terr).filter(x => landInfo(x).group === group),
    held = all.filter(x => campaign.terr[x].o === campaign.me).length,
    helper = locked ? null : heroFor(key),
    move = helper && moves(campaign, helper).get(key);
  let act = '',
    info = '';
  if (move?.attack) {
    const [c, w] = oddsLabel(strength(helper) / Math.max(1, defence(campaign, key)));
    info = `<p>Attaque de ${helper.name} : <em class="${c}">${w}</em></p>`;
    act = `<button class="main" data-o="attack">Attaquer</button>`;
  } else if (move) act = `<button class="main" data-o="go">Envoyer ${helper.name.split(' ')[0]} ici</button>`;
  else if (!isMine) info = '<p class="sub">Aucun de vos héros ne peut l’atteindre cette semaine.</p>';
  if (move && !move.attack && chosenHero !== helper)
    info += `<p class="sub">${helper.name} peut s’y rendre.</p>`;
  if (move && Object.keys(LINKS[key]).some(n => n === move.from && LINKS[key][n] !== 'route'))
    info += `<p class="sub">${LINKS[key][move.from] === 'mer' ? 'Par la mer' : 'Par un col de montagne'} : le voyage prend tout le déplacement restant.</p>`;
  if (heroHere?.f === campaign.me && !locked) {
    if (canRecruit(campaign, heroHere)) act += '<button class="main" data-o="recruit">Recruter</button>';
    else info += '<p class="sub">On recrute dans les grandes cités que vous tenez.</p>';
    if (heroHere.due) act += '<button class="main" data-o="learn">Nouvelle compétence</button>';
  }
  const loot = !land.loot
    ? ''
    : typeof land.loot === 'string'
      ? `<p><b>Trésor gardé : ${ARTS[land.loot][0]}.</b> ${ARTS[land.loot][1]}.</p>`
      : `<p>Butin : ${land.loot}${GOLD}</p>`;
  const owner = isMine ? 'À vous' : land.o ? FACTIONS[land.o].name : 'Territoire libre',
    [groupName, groupGold] = GROUPS[group];
  el.innerHTML = `${tip}<h3>${landInfo(key).name}</h3>
    <p class="sub">${landInfo(key).city}${GREAT.includes(key) ? ', grande cité' : ''}. ${owner}, ${yields(key)}${GOLD} par semaine.</p>
    ${act ? `<div class="acts">${act}</div>` : ''}
    ${info}
    ${heroHere && isMine ? heroCard(heroHere) : ''}
    ${loot}
    <h4>${isMine ? 'Garnison' : 'Défenseurs'}</h4>
    ${heroHere && !isMine ? `<p>${heroHere.name}, niveau ${heroHere.lvl}, commande sur place.</p>` : ''}
    ${armyIcons(isMine ? defendersOnly(key) : defenders(campaign, key))}
    <p class="sub">${groupName} : ${held} sur ${all.length} à vous. Les tenir toutes rapporte ${groupGold}${GOLD} de plus.</p>`;
}
// The garrison without the hero's own army, which heroCard already shows.
const defendersOnly = k => {
  const hero = lordAt(campaign, k);
  if (!hero) return defenders(campaign, k);
  const own = Object.fromEntries(list(hero));
  return defenders(campaign, k)
    .map(([u, n]) => [u, n - (own[u] || 0)])
    .filter(x => x[1] > 0);
};
// A tap on a land selects it, and selects your hero standing there unless the chosen hero could go to that land.
function pickLand(k) {
  if (locked || !k) return;
  panelNote = '';
  selectedLand = k;
  const hero = lordAt(campaign, k);
  if (hero?.f === campaign.me && !(chosenHero && chosenHero !== hero && moves(campaign, chosenHero).has(k)))
    chosenHero = hero;
  drawCampaign();
  $('panel').scrollTop = 0;
}
