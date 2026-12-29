// ---- Orders
const showMapScreen = on => {
  if (on) mood('map', campaign.me);
  document.body.classList.toggle('conquest', on);
  $('conquest').hidden = !on;
};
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
async function fightBattle(battlePlan, human) {
  const battle = human ? await playBattle(battlePlan) : autoPlay(openBattle(campaign, battlePlan));
  return { S: battle, R: settle(campaign, battlePlan, battle) };
}
async function showReport(battle, result, auto) {
  const hero = byId(campaign, result.h),
    ok = battle.over.win === 0;
  if (auto || result.art || result.gold)
    await askPlayer(
      `${poster(ok ? 'victoire' : 'defaite')}<h2>${ok ? 'Victoire' : 'Défaite'} : ${landInfo(result.k).name}</h2>
        <p>${result.text}.</p>${result.f === campaign.me && result.art ? `<p><b>Vous trouvez : ${ARTS[result.art][0]}.</b> ${ARTS[result.art][1]}.</p>` : ''}${result.f === campaign.me && result.gold ? `<p>Butin : ${result.gold}${GOLD}</p>` : ''}${
          auto
            ? `<table>
        <tr><th colspan="2">Votre armée</th>
        </tr>${losses(battle, 0)}<tr><th colspan="2">Adversaire</th>
        </tr>${losses(battle, 1)}</table>`
            : ''
        }`,
      [['', 'Continuer']],
    );
  for (const x of [hero, lordAt(campaign, result.k)])
    if (x?.at && x.f === campaign.me && x.due) await levelUp(x);
}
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
  panelNote = `<b>Pendant la semaine.</b> ${seen.length ? seen.map(x => (x[0] ? `<strong>${x[1]}</strong>` : x[1])).join('. ') + '.' : 'Rien à signaler.'}`;
  chosenHero = lords(campaign, campaign.me)[0] || null;
  selectedLand = chosenHero?.at || null;
  if (chosenHero) centreOn(chosenHero.at);
  saveCampaign();
  drawCampaign();
  $('panel').scrollTop = 0;
  checkEnd();
}
function checkEnd() {
  if (!campaign.over) return;
  const w = campaign.over.win === campaign.me,
    n = campaign.turn;
  store.set('conquest', '');
  locked = true;
  sfx(w ? 'win' : 'lose');
  askPlayer(
    `${poster(w ? 'victoire' : 'defaite')}<h2>${w ? 'Les Sept Cités sont à vous' : 'La conquête est perdue'}</h2>
      <p>${w ? `Votre règne commence après ${plural(n, 'semaine')} de campagne.` : campaign.over.win ? `${FACTIONS[campaign.over.win].name} règne sur les Sept Cités après ${plural(n, 'semaine')}.` : 'Vous n’avez plus ni héros ni grande cité.'}</p>`,
    [['', 'Retour au menu']],
  ).then(() => {
    locked = false;
    campaign = null;
    showMapScreen(false);
    openHome();
  });
}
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
      return say(
        a.k,
        `${hero.name} peut prendre ${landInfo(a.k).name}${GREAT.includes(a.k) ? ' : une grande cité, donc plus d’or, des recrues et un pas vers la victoire.' : typeof campaign.terr[a.k].loot === 'string' ? ' et son trésor.' : ' sans grand risque.'}`,
      );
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
  panelNote = `<b>Conseil.</b> ${w ? `Vous avez assez d’or pour une amélioration : ${WORKS[w][0]}, dans Royaume.` : 'Plus rien d’utile à faire. Terminez la semaine.'}`;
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
