// ---- Orders
// Switches between the map and the battle.
const showMapScreen = on => {
  if (on) mood('map', campaign.me);
  document.body.classList.toggle('conquest', on);
  $('conquest').hidden = !on;
};
// Hands a battle over to the battle screen and waits for its end.
const playBattle = battlePlan =>
  new Promise(r => {
    showMapScreen(false);
    startBattle({
      battle: battlePlan,
      S: openBattle(campaign, battlePlan),
      done: battle => {
        showMapScreen(true);
        setView();
        r(battle);
      },
    });
  });
const losses = (battle, side) =>
  battle.units
    .filter(u => u.side === side)
    .map(u => `<tr><td>${u.T.name}</td><td>${u.w > 0 ? count(u) : 0} sur ${u.T.n}</td></tr>`)
    .join('');
// Fights a battle, played by the player or not, and brings the result back to the map.
async function fightBattle(battlePlan, human) {
  const battle = human ? await playBattle(battlePlan) : autoPlay(openBattle(campaign, battlePlan));
  return { S: battle, R: settle(campaign, battlePlan, battle) };
}
// Tells how a battle ended. After a battle the player led, it only shows up when something was found.
async function showReport(battle, result, auto) {
  const hero = byId(campaign, result.h),
    won = battle.over.win === 0,
    mine = result.f === campaign.me;
  if (auto || result.art || result.gold) {
    const artefact =
      mine && result.art
        ? `<p><b>Vous trouvez : ${ARTS[result.art][0]}.</b> ${ARTS[result.art][1]}.</p>`
        : '';
    const gold = mine && result.gold ? `<p>Butin : ${result.gold}${GOLD}</p>` : '';
    const table = `<table>
      <tr><th colspan="2">Votre armée</th></tr>${losses(battle, 0)}
      <tr><th colspan="2">Adversaire</th></tr>${losses(battle, 1)}
    </table>`;
    await askPlayer(
      `${poster(won ? 'victoire' : 'defaite')}<h2>${won ? 'Victoire' : 'Défaite'} : ${landInfo(result.k).name}</h2>
      <p>${result.text}.</p>
      ${artefact}${gold}${auto ? table : ''}`,
      [['', 'Continuer']],
    );
  }
  for (const x of [hero, lordAt(campaign, result.k)])
    if (x?.at && x.f === campaign.me && x.due) await levelUp(x);
}
// The player attacks: odds, choice between playing and resolving, battle, report.
async function orderAttack(hero, k) {
  const [c, w] = oddsLabel(strength(hero) / Math.max(1, defence(campaign, k))),
    v = await askPlayer(
      `<h2>Attaquer ${landInfo(k).name}</h2>
        <p>Rapport de forces : <em class="${c}">${w}</em></p>
        <h3>${hero.name}</h3>${armyIcons(list(hero))}<h3>Défenseurs</h3>${armyIcons(defenders(campaign, k))}`,
      [
        ['play', 'Mener la bataille'],
        ['auto', 'Résoudre sans jouer'],
        ['no', 'Renoncer'],
      ],
    );
  if (v === 'no') return;
  locked = true;
  drawCampaign();
  if (v === 'auto') {
    const a = landInfo(hero.at),
      b = landInfo(k);
    $('L-' + hero.id).style.transform = `translate(${(a.x + b.x * 2) / 3}px,${(a.y + b.y * 2) / 3}px)`;
    for (let i = 0; i < 4; i++) sfx('gallop', i * 0.2);
    centreOn(k);
    await pause(850);
    for (let i = 0; i < 3; i++) {
      battleAt(k, !i);
      sfx('clang', 0.1);
      await pause(420);
    }
  }
  const { S: battle, R: result } = await fightBattle(setBattle(campaign, hero, k), v === 'play');
  locked = false;
  chosenHero = hero.at ? hero : null;
  selectedLand = k;
  panelNote = '';
  drawCampaign();
  saveCampaign();
  if (v === 'auto') sfx(result.won ? 'win' : 'lose');
  else battleAt(k, true);
  await pause(500);
  await showReport(battle, result, v === 'auto');
  drawCampaign();
  checkEnd();
}
// The rivals play one after the other, then the new week begins. `mark` notices if another campaign was opened meanwhile.
async function endWeek() {
  locked = true;
  panelNote = '';
  chosenHero = null;
  const news = [],
    mark = campaign;
  drawCampaign();
  for (const f of PLAYABLE.filter(x => x !== campaign.me)) {
    let a;
    while ((a = rival(campaign, f))) {
      if (campaign !== mark) return;
      const mine = campaign.terr[a.k].o === campaign.me,
        d = mine && lordAt(campaign, a.k);
      let v = 'auto';
      if (d) {
        selectedLand = a.k;
        centreOn(a.k);
        drawCampaign();
        const [c, w] = oddsLabel(defence(campaign, a.k) / strength(a.h));
        v = await askPlayer(
          `<h2>${a.h.name} attaque ${landInfo(a.k).name}</h2>
            <p>${d.name} défend la place. Rapport de forces : <em class="${c}">${w}</em></p>
            <h3>Vos défenseurs</h3>${armyIcons(defenders(campaign, a.k))}<h3>Assaillants</h3>${armyIcons(list(a.h))}`,
          [
            ['play', 'Mener la bataille'],
            ['auto', 'Résoudre sans jouer'],
          ],
        );
      }
      const { S: battle, R: result } = await fightBattle(setBattle(campaign, a.h, a.k), v === 'play');
      if (campaign !== mark) return;
      news.push([mine, result.text]);
      if (d) {
        if (v === 'auto') sfx(battle.over.win === 0 ? 'win' : 'lose');
        await showReport(battle, result, v === 'auto');
      } else if (mine) {
        centreOn(a.k);
        if (result.won) sfx('panic', 0.3);
      }
      battleAt(a.k, mine);
      drawState();
      await pause(mine ? 1100 : 480);
      if (campaign !== mark) return;
    }
  }
  newWeek(campaign);
  locked = false;
  mapFx.sky(season()[1]);
  banner(`Semaine ${campaign.turn}`, `${season()[0]}, ${income(campaign, campaign.me)}${GOLD} perçus`);
  sfx('capture');
  sfx('coin', 0.5);
  const seen = [...news.filter(x => x[0]), ...news.filter(x => !x[0])];
  campaign.news.splice(0).forEach(x => seen.unshift([true, x]));
  // What concerns the player is in bold and comes first.
  const told = seen.map(([concerned, text]) => (concerned ? `<strong>${text}</strong>` : text));
  panelNote = `<b>Pendant la semaine.</b> ${told.length ? told.join('. ') + '.' : 'Rien à signaler.'}`;
  chosenHero = lords(campaign, campaign.me)[0] || null;
  selectedLand = chosenHero?.at || null;
  if (chosenHero) centreOn(chosenHero.at);
  saveCampaign();
  drawCampaign();
  $('panel').scrollTop = 0;
  checkEnd();
}
// Shows the end of the campaign, once somebody has won.
function checkEnd() {
  if (!campaign.over) return;
  const winner = campaign.over.win,
    won = winner === campaign.me,
    weeks = plural(campaign.turn, 'semaine');
  let story = 'Vous n’avez plus ni héros ni grande cité.';
  if (won) story = `Votre règne commence après ${weeks} de campagne.`;
  else if (winner) story = `${FACTIONS[winner].name} règne sur les Sept Cités après ${weeks}.`;
  store.set('conquest', '');
  locked = true;
  sfx(won ? 'win' : 'lose');
  askPlayer(
    `${poster(won ? 'victoire' : 'defaite')}<h2>${won ? 'Les Sept Cités sont à vous' : 'La conquête est perdue'}</h2>
    <p>${story}</p>`,
    [['', 'Retour au menu']],
  ).then(() => {
    locked = false;
    campaign = null;
    showMapScreen(false);
    openHome();
  });
}
// The Advice button: the first useful thing to do, in this order: recruit, hire, attack, move, build.
function giveAdvice() {
  const say = (k, t) => {
    selectedLand = k;
    centreOn(k);
    panelNote = `<b>Conseil.</b> ${t}`;
    drawCampaign();
    $('panel').scrollTop = 0;
  };
  const mine = lords(campaign, campaign.me);
  if (!mine.length) {
    panelNote = '<b>Conseil.</b> Engagez un héros depuis le bouton Royaume.';
    drawCampaign();
    return;
  }
  for (const hero of mine)
    if (canRecruit(campaign, hero) && price(hero.f, bestRecruits(campaign, hero)) > 60) {
      chosenHero = hero;
      return say(
        hero.at,
        `Recrutez d’abord : ${hero.name} est dans une grande cité et des troupes l’attendent.`,
      );
    }
  if (needsHero(campaign, campaign.me)) {
    panelNote = '<b>Conseil.</b> Votre royaume s’étend : engagez un nouveau héros, dans Royaume.';
    drawCampaign();
    $('panel').scrollTop = 0;
    return;
  }
  const plans = mine.filter(hero => hero.mv > 0).map(hero => [hero, counsel(campaign, hero)]);
  for (const [hero, a] of plans)
    if (a.t === 'attack') {
      chosenHero = hero;
      let reason = ' sans grand risque.';
      if (GREAT.includes(a.k))
        reason = ' : une grande cité, donc plus d’or, des recrues et un pas vers la victoire.';
      else if (typeof campaign.terr[a.k].loot === 'string') reason = ' et son trésor.';
      return say(a.k, `${hero.name} peut prendre ${landInfo(a.k).name}${reason}`);
    }
  for (const [hero, a] of plans)
    if (a.t === 'go') {
      chosenHero = hero;
      return say(
        a.k,
        {
          garde: `Une armée adverse menace. Ramenez ${hero.name} défendre cette cité.`,
          recrues: `Ramenez ${hero.name} vers une grande cité pour y recruter.`,
          front: `Rapprochez ${hero.name} de la frontière.`,
        }[a.why],
      );
    }
  const w = Object.keys(WORKS).find(
    x =>
      campaign.fac[campaign.me].works[x] < WORK_MAX &&
      campaign.fac[campaign.me].gold >= workCost(campaign, campaign.me, x),
  );
  panelNote = w
    ? `<b>Conseil.</b> Vous avez assez d’or pour une amélioration : ${WORKS[w][0]}, dans Royaume.`
    : '<b>Conseil.</b> Plus rien d’utile à faire. Terminez la semaine.';
  drawCampaign();
  $('panel').scrollTop = 0;
}
$('panel').addEventListener('click', async e => {
  const o = e.target.closest('[data-o]')?.dataset.o;
  if (!o || locked) return;
  const a = heroFor(selectedLand);
  if (o === 'attack') orderAttack(a, selectedLand);
  if (o === 'go') {
    for (let i = 0; i < 5; i++) sfx('gallop', i * 0.19);
    go(campaign, a, selectedLand);
    chosenHero = a;
    panelNote = '';
    saveCampaign();
    drawCampaign();
  }
  if (o === 'recruit') {
    panelNote = '';
    hireTroops(lordAt(campaign, selectedLand));
  }
  if (o === 'learn') {
    await levelUp(lordAt(campaign, selectedLand));
    drawCampaign();
  }
});
$('orders').addEventListener('click', e => {
  const o = e.target.closest('[data-o]')?.dataset.o;
  if (locked || !o) return;
  if (o === 'week') endWeek();
  if (o === 'realm') openRealm();
  if (o === 'advise') giveAdvice();
});
