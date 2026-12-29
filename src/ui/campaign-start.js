// Opens the map on a campaign, new or saved.
function openCampaign(c) {
  campaign = c;
  locked = false;
  fires = [];
  mapFx = null;
  panelNote = '';
  chosenHero = lords(campaign, campaign.me)[0] || null;
  selectedLand = chosenHero?.at || null;
  showMapScreen(true);
  view = { x: 500, y: 500, w: innerWidth < 900 ? 430 : 1080 };
  drawMap();
  setView();
  if (selectedLand && innerWidth < 900) centreOn(selectedLand);
  drawCampaign();
}
// Choice of the power and the level.
async function openNewCampaign() {
  const d = $('ask');
  let f = 'royaume',
    lv = 0;
  if (FACTIONS[store.get('army')] && store.get('army') !== 'neutre') f = store.get('army');
  const level = ([name], i) =>
    `<label><input type="radio" name="lv" value="${i}" ${i === lv ? 'checked' : ''}> ${name}</label>`;
  d.innerHTML = `<h2>La Guerre des Sept Cités</h2>
    <p>Trois puissances se disputent 39 territoires. La première qui tient sept grandes cités, sur les ${GREAT.length} du monde, l’emporte.</p>
    ${armies('cf', f, k => `Part de ${landInfo(HOME[k][0]).city}. ${FACTIONS[k].motto}`)}
    <div class="foot">
      <fieldset><legend>Difficulté</legend>${LEVELS.map(level).join('')}</fieldset>
      <button data-v="no">Retour</button>
      <button class="main" data-v="go">Commencer</button>
    </div>`;
  // Opened from the home page: same painted background, no game showing behind; Escape goes back home.
  d.classList.add('first');
  d.onclose = () => {
    d.classList.remove('first');
    d.onclose = null;
  };
  d.oncancel = () => setTimeout(openHome);
  d.onclick = async e => {
    const v = e.target.closest('[data-v]')?.dataset.v;
    if (!v) return;
    f = d.querySelector('[name=cf]:checked').value;
    lv = +d.querySelector('[name=lv]:checked').value;
    d.close();
    if (v === 'no') {
      openHome();
      return;
    }
    openCampaign(newCampaign(f, lv, Math.floor(Math.random() * 2 ** 32)));
    saveCampaign();
    await askPlayer(
      `${poster(campaign.me)}<h2>Votre campagne commence</h2>
        <p>Chaque semaine :</p>
        <ul>
        <li><b>Recrutez</b> avec un héros placé dans une de vos grandes cités, marquées d’un château.</li>
        <li><b>Déplacez</b> vos héros ou attaquez un territoire voisin. Le jeu annonce vos chances.</li>
        <li><b>Terminez la semaine</b> : vos rivaux jouent, puis l’or et les recrues arrivent.</li>
        </ul>
        <p>Le bouton Conseil dit quoi faire si vous hésitez. La partie est enregistrée toute seule.</p>`,
      [['', 'En avant']],
    );
  };
  d.showModal();
}
// The large card of the home page.
const campaignCard = () => {
  const c = savedCampaign();
  let text = 'Levez une armée, déplacez vos héros et prenez sept cités avant vos rivaux.';
  if (c)
    text = `Partie en cours : ${FACTIONS[c.me].name}, semaine ${c.turn}. Grandes cités : ${greats(c, c.me).length} sur ${GOAL}.`;
  return `<section class="card war">
    <span class="pic" style="background-image:var(--p-campagne)"></span>
    <div class="txt">
      <h2>La Guerre des Sept Cités</h2>
      <p>${text}</p>
      <div class="learn">
        ${c ? '<button class="main" data-c="load">Continuer</button>' : ''}
        <button class="${c ? '' : 'main'}" data-c="new">Nouvelle conquête</button>
      </div>
    </div>
  </section>`;
};
