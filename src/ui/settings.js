// ---- Sound and effects
volumes(+(store.get('music') ?? 0.5), +(store.get('sound') ?? 0.7));
setCalm(store.get('calm') == null ? calm : store.get('calm') === '1');
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wakeSound, { capture: true });
addEventListener(
  'click',
  e => {
    if (e.target.closest('button,label')) sfx('click');
  },
  { capture: true },
);
// ---- Settings: one screen, reached from the header and from the home page. Every change applies and is kept at once.
const darkDevice = matchMedia('(prefers-color-scheme:dark)'),
  applyTheme = () => {
    const t = store.get('theme') || 'auto';
    document.documentElement.dataset.theme = t === 'auto' ? (darkDevice.matches ? 'dark' : 'light') : t;
  };
darkDevice.addEventListener('change', applyTheme);
applyTheme();
// A row of buttons of which one is chosen. `list` holds [value, text] pairs.
const choice = (name, title, now, list) => {
  const button = ([value, text]) =>
    `<label><input type="radio" name="${name}" value="${value}" ${value === now ? 'checked' : ''}><span>${text}</span></label>`;
  return `<fieldset class="seg"><legend>${title}</legend><div>${list.map(button).join('')}</div></fieldset>`;
};
const PACES = {
  step: [
    'Pas à pas',
    'Le combat s’arrête après chaque attaque. Vous lisez le résultat, puis vous touchez l’écran pour continuer. Idéal pour apprendre.',
  ],
  1: [
    'Normal',
    'Le combat s’enchaîne tout seul, sans rien toucher. Chaque résultat reste affiché environ une seconde.',
  ],
  2: ['Rapide', 'Le combat s’enchaîne tout seul, deux fois plus vite que Normal.'],
  4: [
    'Très rapide',
    'Le combat s’enchaîne tout seul, quatre fois plus vite que Normal. Les résultats défilent : relisez-les dans le journal.',
  ],
};
const CALMS = [
  'Toutes les animations : météo, nuages, étincelles, tremblements.',
  'Moins d’animations : moins de batterie, et plus fluide sur un appareil lent.',
];
const themeText = () => {
  const t = store.get('theme') || 'auto';
  return t === 'auto'
    ? `Suit votre appareil, qui demande en ce moment un affichage ${darkDevice.matches ? 'sombre' : 'clair'}.`
    : `Toujours ${t === 'dark' ? 'sombre' : 'clair'}, quel que soit votre appareil.`;
};
function openSettings() {
  const d = $('prefs'),
    [music, sound] = volumes(),
    percent = v => (v ? Math.round(v * 100) + ' %' : 'Coupé');
  const slider = (id, name, value) =>
    `<label class="slide"><span>${name}</span><input type="range" id="${id}" min="0" max="1" step=".05" value="${value}"><output>${percent(value)}</output></label>`;
  const languages = [
    ['fr', 'Français'],
    ['en', 'English'],
  ];
  const themes = [
    ['auto', 'Automatique'],
    ['light', 'Clair'],
    ['dark', 'Sombre'],
  ];
  const effects = [
    ['0', 'Complets'],
    ['1', 'Réduits'],
  ];
  const paces = ['step', '1', '2', '4'].map(k => [k, PACES[k][0]]);
  d.innerHTML = `<h2>Réglages</h2>
    ${choice('lang', 'Langue / Language', LANG, languages)}
    <p class="sub">Changer de langue relance le jeu. Une bataille en cours serait à recommencer.</p>
    <h3>Son</h3>
    ${slider('v-m', 'Musique', music)}
    ${slider('v-f', 'Bruitages', sound)}
    <h3>Affichage</h3>
    ${choice('theme', 'Thème', store.get('theme') || 'auto', themes)}
    <p class="sub" id="p-theme">${themeText()}</p>
    ${choice('calm', 'Effets visuels', calm ? '1' : '0', effects)}
    <p class="sub" id="p-calm">${CALMS[calm ? 1 : 0]}</p>
    <h3>Combat</h3>
    ${choice('pace', 'Rythme', pace, paces)}
    <p class="sub" id="p-pace">${PACES[pace][1]}</p>
    <div class="foot"><button class="main" id="p-ok">Fermer</button></div>`;
  d.oninput = e => {
    const { id, name, value } = e.target;
    if (e.target.type === 'range') {
      e.target.nextElementSibling.textContent = percent(+value);
      volumes(+$('v-m').value, +$('v-f').value);
      store.set(id === 'v-m' ? 'music' : 'sound', value);
    }
    if (name === 'lang') {
      store.set('lang', value);
      location.reload();
    }
    if (name === 'theme') {
      store.set('theme', value);
      applyTheme();
      $('p-theme').textContent = themeText();
    }
    if (name === 'calm') {
      setCalm(value === '1');
      store.set('calm', value);
    }
    if (name === 'pace') {
      setPace(value);
      $('p-pace').textContent = PACES[value][1];
    }
    if (name === 'calm') $('p-calm').textContent = CALMS[value];
  };
  d.onchange = e => {
    if (e.target.id === 'v-f') sfx('clang', 0, 2);
  };
  d.onclick = e => {
    if (e.target === d || e.target.id === 'p-ok') d.close();
  };
  d.showModal();
  d.scrollTop = 0;
}
// The fixed words of the page, written here so that they follow the language too.
for (const [q, t] of [
  ['#b-new', 'Menu'],
  ['#b-rules', 'Guide'],
  ['#b-prefs span', 'Réglages'],
  ['#b-auto', 'Auto'],
  ['[data-o=realm]', 'Royaume'],
  ['[data-o=advise]', 'Conseil'],
  ['[data-o=week]', 'Fin de semaine'],
  ['aside h2', 'Ordre de jeu'],
  ['aside h2:last-of-type', 'Journal'],
])
  document.querySelector(q).textContent = t;
$('b-speed').title = 'Rythme du jeu';
$('b-auto').title = 'L’ordinateur joue à votre place';
$('b-prefs').title = 'Réglages';
$('b-prefs').setAttribute('aria-label', 'Réglages');
$('b-prefs').onclick = openSettings;
$('b-new').onclick = () => openHome();
$('b-rules').onclick = () => $('rules').showModal();
