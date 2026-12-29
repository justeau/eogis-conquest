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
async function openNewCampaign() {
  const d = $('ask');
  let f = 'royaume',
    lv = 0;
  if (FACTIONS[store.get('army')] && store.get('army') !== 'neutre') f = store.get('army');
  d.innerHTML = `<h2>La Guerre des Sept Cités</h2>
    <p>Trois puissances se disputent 39 territoires. La première qui tient sept grandes cités, sur les ${GREAT.length} du monde, l’emporte.</p>
    <div class="pick">${PLAYABLE.map(
      k => `<label><input type="radio" name="cf" value="${k}" ${k === f ? 'checked' : ''}><div class="top" data-f="${k}" style="${colors(k)}">${ART['blason-' + k] ? blason(k) : icon(CREST[k])}</div>
    <div class="txt"><strong>${FACTIONS[k].name}</strong><p>Part de ${landInfo(HOME[k][0]).city}. ${FACTIONS[k].motto}</p>
    </div>
    </label>`,
    ).join('')}</div>
    <div class="foot"><fieldset><legend>Difficulté</legend>${LEVELS.map(([n], i) => `<label><input type="radio" name="lv" value="${i}" ${i === lv ? 'checked' : ''}> ${n}</label>`).join('')}</fieldset><button data-v="no">Retour</button><button class="main" data-v="go">Commencer</button></div>`;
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
const campaignCard = () => {
  const c = savedCampaign();
  return `<section class="card war"><span class="pic" style="background-image:var(--p-campagne)"></span><div class="txt"><h2>La Guerre des Sept Cités</h2>
    <p>${c ? `Partie en cours : ${FACTIONS[c.me].name}, semaine ${c.turn}. Grandes cités : ${greats(c, c.me).length} sur ${GOAL}.` : 'Levez une armée, déplacez vos héros et prenez sept cités avant vos rivaux.'}</p>
    <div class="learn">${c ? '<button class="main" data-c="load">Continuer</button>' : ''}<button class="${c ? '' : 'main'}" data-c="new">Nouvelle conquête</button></div>
    </div>
    </section>`;
};
