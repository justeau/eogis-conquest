// The map screen: shows the conquest and turns taps into orders.
let campaign = null,
  selectedLand = null,
  chosenHero = null,
  view = null,
  locked = false,
  panelNote = '';
// The game in progress, or null. A finished or unreadable one does not count.
const savedCampaign = () => {
  try {
    const c = JSON.parse(store.get('conquest'));
    return c?.v === 1 && !c.over ? refresh(c) : null;
  } catch {
    return null;
  }
};
const saveCampaign = () => store.set('conquest', JSON.stringify(campaign)),
  landInfo = k => MAP.terr[k],
  short = f => (f ? FACTIONS[f].short : 'libre');
const armyIcons = l =>
  `<div class="men">${l.map(([k, n]) => `<span title="${UNITS[k].name}">${icon(k)}<b>${n}</b></span>`).join('')}</div>`;
const oddsLabel = r =>
  r >= 1.7
    ? ['yes', 'Très favorable']
    : r >= 1.1
      ? ['yes', 'Favorable']
      : r >= 0.85
        ? ['', 'Incertain']
        : ['bad', r >= 0.65 ? 'Risqué' : 'Perdu d’avance'];
