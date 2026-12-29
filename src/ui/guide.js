$('rules').innerHTML =
  `<div class="foot top0"><h2>Guide</h2><button class="main" id="r-ok">Fermer</button></div>
<h3>L’essentiel</h3>
  <ul>
  <li>Frappez le premier : la riposte ne vient que des survivants.</li>
  <li>Placez les unités solides devant, les tireurs derrière.</li>
  <li>Attaquez à plusieurs la même cible.</li>
  <li>Regardez l’annonce avant de confirmer : elle dit si l’échange est bon.</li>
  </ul>
${[...PLAYABLE, 'neutre']
  .map(k => [k, FACTIONS[k]])
  .map(
    ([k, F]) =>
      `<h3>${F.name}</h3>${F.units
        .map(
          u => `<div class="unitrow">${mini(u.k, k)}<div><strong>${u.name}</strong>${advice(u.k)}</div>
        </div>`,
        )
        .join('')}`,
  )
  .join('')}
<h3>Conquête</h3>
  <ul>
  <li>Tenez ${GOAL} grandes cités pour gagner. Elles rapportent plus d’or et fournissent les recrues.</li>
  <li>Un héros se déplace de 2 territoires par semaine sur vos terres. Une attaque, un col ou une traversée met fin à son voyage.</li>
  <li>Un héros laissé dans une cité renforce sa garnison.</li>
  <li>Les territoires marqués d’un trésor sont gardés par un monstre : troll, vouivre ou cyclope.</li>
  <li>Un héros vaincu perd son armée. Vous pouvez en engager un autre depuis Royaume.</li>
  </ul>
<h3>Combat</h3>
  <ul>
  <li>On lance un dé par attaque. Chaque touche peut être annulée par un dé de sauvegarde, que les armes perforantes rendent plus difficile.</li>
  <li>L’unité attaquée riposte, une fois par tour.</li>
  <li>Une unité au contact d’un ennemi ne peut plus tirer.</li>
  <li>Passer à côté d’un ennemi arrête le mouvement, sauf en volant.</li>
  <li>Après ${LAST_ROUND} tours, l’armée la mieux conservée gagne.</li>
  </ul>
<h3>Moral</h3>
  <ul>
  <li>Une unité qui perd d’un coup un quart de ses forces lance deux dés. Au-dessus de son moral, elle fuit.</li>
  <li>Elle tente de se rallier à chaque tour. Après deux échecs, elle est perdue si elle a atteint le bord du plateau.</li>
  </ul>
<h3>Terrain</h3>
  <ul>
  <li>Forêt : coûte 2 en mouvement, et les tirs y touchent moins bien.</li>
  <li>Colline : +1 pour toucher une cible plus basse.</li>
  <li>Rochers : infranchissables, sauf en volant.</li>
  </ul>
<h3>Magie</h3>
  <ul>
  <li>Votre héros lance un sort par tour, sans consommer l’action de l’unité.</li>
  <li>Il regagne 1 point de magie par tour.</li>
  </ul>
<h3>Crédits</h3>
  <p class="sub">Bruitages adaptés de Battle for Wesnoth (GPL 2 ou plus) et du RPG Sound Pack d’artisticdude (CC0). Carte d’après Natural Earth. Code sous licence MIT. Détails et sources : github.com/justeau/eogis-conquest</p>`;
$('r-ok').onclick = () => $('rules').close();
for (const q of [smallScreen, uprightPhone])
  q.addEventListener('change', () => {
    if (!battle || document.body.classList.contains('conquest')) return;
    drawBoard();
    drawPanels();
    drawHighlights(pendingOrder);
  });
