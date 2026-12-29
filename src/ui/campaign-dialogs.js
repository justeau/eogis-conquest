// ---- Dialogs
function askPlayer(html, buttons) {
  return new Promise(r => {
    const d = $('ask');
    d.innerHTML =
      html +
      `<div class="foot">${buttons.map(([v, t], i) => `<button data-v="${v}" class="${i ? '' : 'main'}">${t}</button>`).join('')}</div>`;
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
async function hireTroops(hero) {
  const f = hero.f,
    realm = campaign.fac[f],
    n = bestRecruits(campaign, hero),
    d = $('ask');
  await new Promise(done => {
    const draw = () => {
      const p = price(f, n);
      d.innerHTML = `<h2>Recruter à ${landInfo(hero.at).city}</h2>
        <p>Vous avez ${realm.gold}${GOLD}. De nouvelles recrues arrivent chaque semaine.</p>
        <div class="shop">${units(f)
          .map((u, i) => {
            const max = Math.floor(realm.pool[i]);
            return `<div>${`<div class="crest" style="${colors(f)}">${icon(u.k)}</div>`}<span><b>${u.name}</b><small>${u.cost}${GOLD} pièce, ${max} disponible${max > 1 ? 's' : ''}, ${hero.army[i]} dans l’armée</small></span><button data-i="${i}" data-d="-1" ${n[i] ? '' : 'disabled'} aria-label="Moins">−</button><output>${n[i]}</output><button data-i="${i}" data-d="1" ${n[i] < max && p + u.cost <= realm.gold ? '' : 'disabled'} aria-label="Plus">+</button></div>`;
          })
          .join('')}</div>
          <div class="foot"><button class="main" data-v="ok" ${p ? '' : 'disabled'}>Recruter pour ${p}${GOLD}</button><button data-v="no">Fermer</button></div>`;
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
async function openRealm() {
  for (;;) {
    const realm = campaign.fac[campaign.me],
      seat = heroSeat(campaign, campaign.me),
      hc = heroCost(campaign, campaign.me),
      n = lords(campaign, campaign.me).length,
      g = growth(campaign, campaign.me);
    const d = $('ask'),
      v = await new Promise(r => {
        d.innerHTML = `${poster(campaign.me)}<h2>${FACTIONS[campaign.me].name}</h2>
          <p>${realm.gold}${GOLD}, ${income(campaign, campaign.me)} de plus chaque semaine. Recrues par semaine : ${units(
            campaign.me,
          )
            .map((u, i) => `${g[i] >= 1.5 ? Math.round(g[i]) : 'quelques'} ${u.name.toLowerCase()}`)
            .join(', ')}.</p>
      <div class="shop">${Object.entries(WORKS)
        .map(([w, x]) => {
          const l = realm.works[w],
            c = workCost(campaign, campaign.me, w);
          return `<div><span><b>${x[0]}${l ? ', niveau ' + l : ''}</b><small>${x[1]}</small></span><button data-v="${w}" ${l < WORK_MAX && realm.gold >= c ? '' : 'disabled'}>${l < WORK_MAX ? c + GOLD : 'Complet'}</button></div>`;
        })
        .join(
          '',
        )}<div><span><b>Nouveau héros</b><small>${n >= 3 ? 'Vous en avez déjà trois.' : seat ? `Il arrive à ${landInfo(seat).city} avec une petite troupe.` : 'Il faut une grande cité sans héros.'}</small></span><button data-v="hero" ${n < 3 && seat && realm.gold >= hc ? '' : 'disabled'}>${hc}${GOLD}</button></div>
          </div>
      <h3>Les puissances</h3>
        <table>${PLAYABLE.map(
          f => `<tr><td>${FACTIONS[f].name}</td>
        <td>${campaign.fac[f].out ? 'vaincue' : `${plural(lands(campaign, f).length, 'territoire')}, ${plural(greats(campaign, f).length, 'grande')} cité${greats(campaign, f).length > 1 ? 's' : ''}`}</td>
        </tr>`,
        ).join('')}</table>
        <div class="foot"><button class="main" data-v="">Fermer</button></div>`;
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
