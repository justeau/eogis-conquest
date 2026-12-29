// ---- Dialogs
let myArmy = FACTIONS[store.get('army')] ? store.get('army') : 'royaume',
  foeArmy = myArmy === 'chaos' ? 'royaume' : 'chaos';
const lessonsDone = () => Math.min(LESSONS.length, +store.get('learned') || 0);
// The home page: one card for each way to play. The free battle and the lessons open in a window of their own.
function openHome() {
  mood('map', myArmy);
  const n = lessonsDone(),
    rec = (store.get('record') || '0,0').split(',').map(Number),
    d = $('start');
  const card = (id, pic, title, text, go, tag = '') =>
    `<button class="card" id="${id}"><span class="pic" style="background-image:var(--p-${pic})">${tag ? `<em>${tag}</em>` : ''}</span><span class="txt"><strong>${title}</strong><span>${text}</span><u>${go}</u></span></button>`;
  d.innerHTML = `${poster('accueil', LOGO || '<p class="title">EoGIS <b>Conquest</b></p>')}<div id="s-top"><button id="s-rules">Guide</button><button id="s-prefs" class="gear">${$('b-prefs').innerHTML}</button></div>
  <div class="home">${campaignCard()}
  ${card('s-free', 'bataille', 'Bataille libre', rec[0] + rec[1] ? `Un combat unique, avec l’armée de votre choix. Jusqu’ici : ${plural(rec[0], 'victoire')}, ${plural(rec[1], 'défaite')}.` : 'Un combat unique, avec l’armée de votre choix.', 'Choisir mon armée')}
  ${card('s-learn', 'entrainement', 'Entraînement', n === LESSONS.length ? 'Les cinq leçons sont réussies. Vous pouvez les rejouer.' : n ? `${n > 1 ? n + ' leçons réussies' : '1 leçon réussie'} sur ${LESSONS.length}.` : 'Cinq petits combats, une idée à la fois.', n && n < LESSONS.length ? 'Continuer' : 'Voir les leçons', !n && !savedCampaign() ? 'Commencez ici' : '')}</div>`;
  d.querySelectorAll('[data-c]').forEach(b => {
    b.onclick = () => {
      d.close();
      if (b.dataset.c === 'load') openCampaign(savedCampaign());
      else openNewCampaign();
    };
  });
  d.querySelector('.war .pic').onclick = () => d.querySelector('.war .main').click();
  $('s-prefs').onclick = openSettings;
  $('s-rules').onclick = () => $('rules').showModal();
  $('s-free').onclick = freeBattle;
  $('s-learn').onclick = training;
  if (!d.open) d.showModal();
}
// A window that takes the place of the home page, on the same painted background. Escape and "Retour" go back.
function openRoom(draw, act) {
  const d = $('ask');
  $('start').close();
  d.classList.add('first');
  d.onclose = () => {
    d.classList.remove('first');
    d.onclose = d.onchange = null;
  };
  d.oncancel = () => setTimeout(openHome);
  d.innerHTML = draw();
  d.onclick = e => {
    const v = e.target.closest('[data-v]')?.dataset.v;
    if (!v) return;
    if (v === 'no') {
      d.close();
      openHome();
    } else act(v, d);
  };
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  return d;
}
const armies = (name, cur, text) =>
  `<div class="pick">${PLAYABLE.map(
    k => `<label><input type="radio" name="${name}" value="${k}" ${k === cur ? 'checked' : ''}><div class="top" data-f="${k}" style="${colors(k)}">${ART['blason-' + k] ? blason(k) : icon(CREST[k])}</div>
    <div class="txt"><strong>${FACTIONS[k].name}</strong><p>${text(k)}</p>
    </div>
    </label>`,
  ).join('')}</div>`;
function freeBattle() {
  const foes = () => {
    const f = PLAYABLE.filter(k => k !== myArmy);
    if (!f.includes(foeArmy)) foeArmy = f[0];
    return `<legend>Contre</legend>${f.map(k => `<label><input type="radio" name="foe" value="${k}" ${k === foeArmy ? 'checked' : ''}> ${FACTIONS[k].short}</label>`).join('')}`;
  };
  const d = openRoom(
    () =>
      `<h2>Bataille libre</h2>
        <p>Cinq unités de chaque côté. Choisissez votre armée.</p>${armies('army', myArmy, k => FACTIONS[k].motto)}<div class="foot"><fieldset id="foes">${foes()}</fieldset><button data-v="no">Retour</button><button class="main" data-v="go" id="s-go">Partir en guerre</button></div>`,
    () => {
      d.close();
      store.set('army', myArmy);
      startBattle();
    },
  );
  d.onchange = e => {
    if (e.target.name === 'army') {
      myArmy = e.target.value;
      $('foes').innerHTML = foes();
    } else foeArmy = e.target.value;
  };
}
function training() {
  const n = lessonsDone();
  openRoom(
    () => `<h2>Entraînement</h2>
      <p>${n === LESSONS.length ? 'Les cinq leçons sont réussies. Vous pouvez les rejouer.' : 'Chaque leçon est un petit combat qui explique une seule idée. La suivante s’ouvre quand vous gagnez.'}</p>
  <div class="steps">${LESSONS.map((l, i) => `<button data-v="${i}" data-l="${i}" ${i === n ? 'class="main" autofocus' : ''} ${i > n ? 'disabled' : ''}><b>${i < n ? '✓' : i + 1}</b><span><strong>${l.name}</strong><small>${LESSON_SUMMARY[i]}</small></span></button>`).join('')}</div>
    <div class="foot"><button data-v="no">Retour</button></div>`,
    (v, d) => {
      d.close();
      startBattle(LESSONS[+v]);
    },
  );
}
const LESSON_SUMMARY = [
  'Déplacer, attaquer, lire les dés.',
  'Piquiers et arbalétriers : protéger ses tireurs.',
  'Lancer la cavalerie au bon moment.',
  'Faire fuir l’ennemi et lancer des sorts.',
  'Abattre un géant à plusieurs.',
];
