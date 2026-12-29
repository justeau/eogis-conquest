// ---- Dialogs
// Shows a window with buttons and gives back the value of the one pressed. Escape does not close it.
function askPlayer(html, buttons) {
  return new Promise(r => {
    const d = $('ask');
    const button = ([value, text], i) =>
      `<button data-v="${value}" class="${i ? '' : 'main'}">${text}</button>`;
    d.innerHTML = `${html}<div class="foot">${buttons.map(button).join('')}</div>`;
    d.oncancel = e => e.preventDefault();
    d.onclick = e => {
      const b = e.target.closest('[data-v]');
      if (b) {
        d.close();
        r(b.dataset.v);
      }
    };
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  });
}
// One choice of skill for each level gained.
async function levelUp(hero) {
  while (hero.due > 0) {
    sfx('level');
    const o = choices(campaign, hero);
    if (!o.length) {
      hero.due = 0;
      break;
    }
    const v = await askPlayer(
      `<h2>${hero.name} passe au niveau ${hero.lvl - hero.due + 1}</h2>
        <p>Choisissez une compétence.</p>${o.map(s => `<p><b>${SKILLS[s][0]}.</b> ${SKILLS[s][1]}.</p>`).join('')}`,
      o.map(s => [s, SKILLS[s][0]]),
    );
    learn(hero, v);
  }
  saveCampaign();
}
// The recruiting window, opened with the best purchase already filled in.
async function hireTroops(hero) {
  const f = hero.f,
    realm = campaign.fac[f],
    n = bestRecruits(campaign, hero),
    d = $('ask');
  await new Promise(done => {
    const draw = () => {
      const total = price(f, n);
      const row = (u, i) => {
        const max = Math.floor(realm.pool[i]),
          canAdd = n[i] < max && total + u.cost <= realm.gold;
        return `<div>
          <div class="crest" style="${colors(f)}">${icon(u.k)}</div>
          <span><b>${u.name}</b><small>${u.cost}${GOLD} pièce, ${max} disponible${max > 1 ? 's' : ''}, ${hero.army[i]} dans l’armée</small></span>
          <button data-i="${i}" data-d="-1" ${n[i] ? '' : 'disabled'} aria-label="Moins">−</button>
          <output>${n[i]}</output>
          <button data-i="${i}" data-d="1" ${canAdd ? '' : 'disabled'} aria-label="Plus">+</button>
        </div>`;
      };
      d.innerHTML = `<h2>Recruter à ${landInfo(hero.at).city}</h2>
        <p>Vous avez ${realm.gold}${GOLD}. De nouvelles recrues arrivent chaque semaine.</p>
        <div class="shop">${units(f).map(row).join('')}</div>
        <div class="foot">
          <button class="main" data-v="ok" ${total ? '' : 'disabled'}>Recruter pour ${total}${GOLD}</button>
          <button data-v="no">Fermer</button>
        </div>`;
    };
    draw();
    d.oncancel = () => done();
    d.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.i) {
        n[b.dataset.i] += +b.dataset.d;
        draw();
        return;
      }
      if (b.dataset.v === 'ok') {
        recruit(campaign, hero, n);
        sfx('coin');
        sfx('rally', 0.3);
      }
      d.close();
      done();
    };
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  });
  saveCampaign();
  drawCampaign();
}
// What the realm window shows: gold, works to build, a new hero to hire, and how the powers stand.
function realmHtml() {
  const me = campaign.me,
    realm = campaign.fac[me],
    seat = heroSeat(campaign, me),
    cost = heroCost(campaign, me),
    heroes = lords(campaign, me).length,
    weekly = growth(campaign, me);
  const recruits = units(me)
    .map((u, i) => `${weekly[i] >= 1.5 ? Math.round(weekly[i]) : 'quelques'} ${u.name.toLowerCase()}`)
    .join(', ');
  const work = ([key, [name, text]]) => {
    const level = realm.works[key],
      price = workCost(campaign, me, key),
      open = level < WORK_MAX;
    return `<div>
      <span><b>${name}${level ? ', niveau ' + level : ''}</b><small>${text}</small></span>
      <button data-v="${key}" ${open && realm.gold >= price ? '' : 'disabled'}>${open ? price + GOLD : 'Complet'}</button>
    </div>`;
  };
  let arrival = 'Il faut une grande cité sans héros.';
  if (heroes >= 3) arrival = 'Vous en avez déjà trois.';
  else if (seat) arrival = `Il arrive à ${landInfo(seat).city} avec une petite troupe.`;
  const standing = f =>
    campaign.fac[f].out
      ? 'vaincue'
      : `${plural(lands(campaign, f).length, 'territoire')}, ${plural(greats(campaign, f).length, 'grande')} cité${greats(campaign, f).length > 1 ? 's' : ''}`;
  return `${poster(me)}<h2>${FACTIONS[me].name}</h2>
    <p>${realm.gold}${GOLD}, ${income(campaign, me)} de plus chaque semaine. Recrues par semaine : ${recruits}.</p>
    <div class="shop">
      ${Object.entries(WORKS).map(work).join('')}
      <div>
        <span><b>Nouveau héros</b><small>${arrival}</small></span>
        <button data-v="hero" ${heroes < 3 && seat && realm.gold >= cost ? '' : 'disabled'}>${cost}${GOLD}</button>
      </div>
    </div>
    <h3>Les puissances</h3>
    <table>${PLAYABLE.map(f => `<tr><td>${FACTIONS[f].name}</td><td>${standing(f)}</td></tr>`).join('')}</table>
    <div class="foot"><button class="main" data-v="">Fermer</button></div>`;
}
// Stays open after each purchase, until the player closes it.
async function openRealm() {
  for (;;) {
    const d = $('ask'),
      v = await new Promise(r => {
        d.innerHTML = realmHtml();
        d.oncancel = () => r('');
        d.onclick = e => {
          const b = e.target.closest('[data-v]');
          if (b) r(b.dataset.v);
        };
        if (!d.open) d.showModal();
        d.scrollTop = 0;
      });
    if (!v) {
      d.close();
      break;
    }
    if (v === 'hero') {
      const hero = hire(campaign, campaign.me);
      chosenHero = hero;
      selectedLand = hero.at;
      sfx('rally');
    } else {
      build(campaign, campaign.me, v);
      sfx('build');
    }
    saveCampaign();
    drawCampaign();
  }
}
