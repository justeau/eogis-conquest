// Without argument: a free battle. With a lesson, or with a battle coming from the conquest.
function startBattle(request = null) {
  campaignBattle = request?.battle ? request : null;
  if (campaignBattle) request = null;
  battleId++;
  if (!campaignBattle) {
    document.body.classList.remove('conquest');
    $('conquest').hidden = true;
  }
  waiting = null;
  currentLesson = request;
  hintsShown = new Set();
  coachText = '';
  if (auto) $('b-auto').click();
  const seed = (Math.random() * 2 ** 32) >>> 0;
  battle = campaignBattle
    ? campaignBattle.S
    : request
      ? newBattle('royaume', request.foe, seed, lessonSetup(request))
      : newBattle(myArmy, foeArmy, seed);
  busy = false;
  spell = pendingOrder = hover = pickedUnit = null;
  mustConfirm = magicOpen = false;
  dice = '';
  $('log').innerHTML = '';
  if ($('end').open) $('end').close();
  phase = request ? 'play' : 'deploy';
  drawBoard();
  drawPanels();
  drawHighlights();
  mood('battle', battle.heroes[0].f);
  if (request) {
    busy = true;
    versus().then(ok => ok && playEvents(advance(battle)));
    return;
  }
  setTray(
    '<p><b>Placez vos troupes</b></p><p class="sub">Touchez une unité, puis une case claire. Sur une case occupée, les deux unités échangent leur place. Mettez les tireurs derrière.</p>',
  );
}
// Victory: the crest of the winner in a golden light, embers rising from the battlefield.
function celebrate() {
  const { width: w, height: h } = $('field').viewBox.baseVal,
    f = battle.heroes[mySide].f,
    d = document.createElement('div');
  for (let i = 0; i < (calm ? 20 : 90); i++)
    boardFx.add({
      kind: 'ember',
      x: Math.random() * w,
      y: h * (0.55 + Math.random() * 0.5),
      vx: (Math.random() - 0.5) * 20,
      vy: -(50 + Math.random() * 110),
      life: 1.6 + Math.random() * 1.8,
      wait: Math.random() * 1.1,
      size: 2 + Math.random() * 3.5,
      spin: 1 + Math.random() * 2.5,
      color: ['#ffb02e', '#ff7a1c', '#ffd76a'][i % 3],
    });
  d.className = 'triumph';
  d.innerHTML = `<i></i>${blason(f)}<b>Victoire</b>`;
  $('field').parentElement.append(d);
  setTimeout(() => d.remove(), 2700);
}
// The result window. In a campaign, it leads back to the map through campaignBattle.done().
async function finishBattle() {
  const finishedIn = battleId,
    victory = battle.over.win === mySide;
  mood(null);
  sfx(victory ? 'win' : 'lose');
  if (victory) celebrate();
  await (victory && !auto
    ? new Promise(r => setTimeout(r, speed() > 1 ? 1500 : 2300))
    : sleep(auto ? 600 : 1500));
  if (finishedIn !== battleId) return;
  const winner = battle.over.win,
    won = winner === mySide,
    playedLesson = currentLesson,
    lessonIndex = LESSONS.indexOf(playedLesson),
    isLastLesson = lessonIndex === LESSONS.length - 1;
  if (playedLesson) {
    if (won) store.set('learned', Math.max(lessonsDone(), lessonIndex + 1));
  } else if (winner >= 0 && !campaignBattle) {
    const record = (store.get('record') || '0,0').split(',').map(Number);
    record[won ? 0 : 1]++;
    store.set('record', record.join());
  }
  const rows = [0, 1]
    .map(
      s =>
        `<tr><th colspan="3">${FACTIONS[battle.heroes[s].f].name}</th></tr>` +
        battle.units
          .filter(unit => unit.side === s)
          .map(
            unit =>
              `<tr><td>${unit.T.name}</td>
                <td>${count(unit)} sur ${unit.T.n}</td>
                <td>${unit.w ? '' : 'perdue'}</td>
                </tr>`,
          )
          .join(''),
    )
    .join('');
  const late = `Après ${LAST_ROUND} tours, l’armée la mieux conservée l’emporte.`;
  let story = 'Votre armée est balayée. Le bouton Conseil peut vous proposer une action et l’expliquer.';
  if (battle.over.time) story = late;
  else if (won) story = 'Le champ de bataille est à vous.';
  const learnt = playedLesson
    ? `<h3>À retenir</h3><ul>${playedLesson.learnt.map(t => `<li>${t}</li>`).join('')}</ul>`
    : '';
  let buttons = `<button class="main" id="e-again">${playedLesson ? 'Réessayer' : 'Revanche'}</button>`;
  if (playedLesson && won) {
    const label = isLastLesson
      ? 'Vers la vraie bataille'
      : `Combat suivant : ${LESSONS[lessonIndex + 1].name}`;
    buttons = `<button class="main" id="e-next">${label}</button><button id="e-again">Rejouer</button>`;
  }
  $('end').innerHTML =
    `${poster(won ? 'victoire' : 'defaite')}<h2>${won ? 'Victoire' : winner < 0 ? 'Match nul' : 'Défaite'}</h2>
      <p>${story}</p>
      ${learnt}
      <table>${rows}</table>
      <div class="foot">${buttons}<button id="e-menu">Menu</button></div>`;
  if (campaignBattle) {
    const playedCampaignBattle = campaignBattle;
    $('end').innerHTML = `${poster(won ? 'victoire' : 'defaite')}<h2>${won ? 'Victoire' : 'Défaite'}</h2>
        <p>${battle.over.time ? late : ''} Un cinquième des combattants tombés rejoint l’armée victorieuse.</p>
        <table>${rows}</table>
        <div class="foot"><button class="main" id="e-map">Retour à la carte</button></div>`;
    $('e-map').onclick = () => {
      $('end').close();
      phase = 'end';
      playedCampaignBattle.done(playedCampaignBattle.S);
    };
    $('end').showModal();
    $('end').scrollTop = 0;
    return;
  }
  $('e-again').onclick = () => startBattle(playedLesson);
  $('e-menu').onclick = () => {
    $('end').close();
    openHome();
  };
  if (playedLesson && won)
    $('e-next').onclick = () => {
      if (isLastLesson) {
        $('end').close();
        freeBattle();
      } else startBattle(LESSONS[lessonIndex + 1]);
    };
  $('end').showModal();
  $('end').scrollTop = 0;
}
