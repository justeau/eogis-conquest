// The three armies. All names and creatures are original or common folklore.
// n models, hp per model, a attacks, hit/save needed on a d6, ap save penalty, dmg per failed save,
// mv hexes, init order in the round, ld morale (2d6 must not exceed it), r ranged attack, cost points per model.
export const TRAITS = {
  pikes: ['Mur de piques', 'Frappe en premier quand on la charge, et annule le bonus de charge.'],
  shield: ['Grands boucliers', '+1 en sauvegarde contre les tirs.'],
  charge: ['Charge', 'Après 3 cases parcourues ou plus : +1 attaque par combattant et armure ennemie réduite de 1.'],
  fly: ['Vol', 'Survole les obstacles et les unités.'],
  fear: ['Effroi', 'Les ennemis frappés testent leur moral à −1.'],
  frenzy: ['Frénésie', '+1 attaque par combattant quand l’unité a perdu la moitié de ses points de vie.'],
  dodge: ['Esquive', 'Sauvegarde jamais réduite par la perforation des armes.'],
  first: ['Vifs comme l’éclair', 'Touche plus facilement (+1) lors des ripostes.'],
  woods: ['Enfant des bois', 'Les forêts ne ralentissent pas l’unité.'],
  regen: ['Sève vive', 'Récupère 2 points de vie au début de chaque tour.'],
  brave: ['Inébranlable', 'Ne fuit jamais.'],
};
export const FACTIONS = {
  royaume: {
    name: 'Le Royaume d’Aubelys', short: 'Royaume', color: '#2b4c86', dark: '#17294b', hero: 'Aliénor de Hautegarde', title: 'Grande maréchale',
    motto: 'Solides, blindés, redoutables quand ils chargent au bon moment.',
    units: [
      { k: 'piquiers', name: 'Piquiers', n: 18, hp: 1, a: 1, hit: 4, save: 5, ap: 0, dmg: 1, mv: 4, init: 4, ld: 7, tr: ['pikes'], cost: 7 },
      { k: 'arbaletriers', name: 'Arbalétriers', n: 12, hp: 1, a: 1, hit: 5, save: 6, ap: 0, dmg: 1, mv: 3, init: 5, ld: 7, tr: [], cost: 11, r: { a: 1, hit: 4, ap: 1, dmg: 1, rng: 8 } },
      { k: 'gardes', name: 'Hommes d’armes', n: 14, hp: 1, a: 2, hit: 4, save: 4, ap: 0, dmg: 1, mv: 4, init: 6, ld: 8, tr: ['shield'], cost: 12 },
      { k: 'chevaliers', name: 'Chevaliers', n: 6, hp: 3, a: 2, hit: 3, save: 3, ap: 1, dmg: 1, mv: 7, init: 8, ld: 9, tr: ['charge'], cost: 34 },
      { k: 'griffons', name: 'Griffons', n: 2, hp: 7, a: 4, hit: 3, save: 4, ap: 1, dmg: 2, mv: 8, init: 10, ld: 8, tr: ['fly', 'fear'], cost: 80 },
    ],
    spells: ['benediction', 'soin', 'lumiere'],
  },
  chaos: {
    name: 'Les Légions du Gouffre', short: 'Chaos', color: '#8d2320', dark: '#3c0f10', hero: 'Vharok le Sans-Aube', title: 'Seigneur du Gouffre',
    motto: 'Brutaux et rapides. Peu de tirs, tout dans le choc.',
    units: [
      { k: 'maraudeurs', name: 'Maraudeurs', n: 20, hp: 1, a: 1, hit: 4, save: 5, ap: 0, dmg: 1, mv: 5, init: 5, ld: 6, tr: ['frenzy'], cost: 7 },
      { k: 'cracheurs', name: 'Crache-braise', n: 10, hp: 1, a: 1, hit: 4, save: 6, ap: 0, dmg: 1, mv: 4, init: 6, ld: 7, tr: [], cost: 15, r: { a: 1, hit: 3, ap: 2, dmg: 1, rng: 6 } },
      { k: 'molosses', name: 'Molosses', n: 10, hp: 2, a: 2, hit: 4, save: 6, ap: 0, dmg: 1, mv: 8, init: 9, ld: 6, tr: ['charge'], cost: 16 },
      { k: 'maudits', name: 'Guerriers maudits', n: 8, hp: 2, a: 2, hit: 3, save: 3, ap: 1, dmg: 1, mv: 4, init: 4, ld: 9, tr: ['brave'], cost: 26 },
      { k: 'demon', name: 'Démon cornu', n: 1, hp: 15, a: 7, hit: 3, save: 4, ap: 2, dmg: 2, mv: 6, init: 7, ld: 9, tr: ['fly', 'fear'], cost: 190 },
    ],
    spells: ['rage', 'malediction', 'brasier'],
  },
  elfes: {
    name: 'La Cour de Sylvelune', short: 'Elfes', color: '#2d6a4a', dark: '#123324', hero: 'Ysaël Feuille-d’Argent', title: 'Voix de la forêt',
    motto: 'Rapides et précis, mais fragiles. Il faut choisir ses combats.',
    units: [
      { k: 'lanciers', name: 'Lanciers', n: 15, hp: 1, a: 1, hit: 3, save: 5, ap: 0, dmg: 1, mv: 5, init: 7, ld: 8, tr: ['first'], cost: 10 },
      { k: 'archers', name: 'Archers', n: 12, hp: 1, a: 1, hit: 4, save: 6, ap: 0, dmg: 1, mv: 5, init: 8, ld: 8, tr: ['woods'], cost: 13, r: { a: 1, hit: 3, ap: 1, dmg: 1, rng: 9 } },
      { k: 'danselames', name: 'Danse-lames', n: 8, hp: 1, a: 3, hit: 3, save: 4, ap: 1, dmg: 1, mv: 6, init: 9, ld: 8, tr: ['dodge'], cost: 22 },
      { k: 'cerfs', name: 'Chevaucheurs de cerfs', n: 5, hp: 3, a: 2, hit: 3, save: 4, ap: 2, dmg: 1, mv: 8, init: 10, ld: 8, tr: ['charge', 'woods'], cost: 32 },
      { k: 'ancien', name: 'Ancien des bois', n: 1, hp: 13, a: 6, hit: 3, save: 3, ap: 2, dmg: 2, mv: 4, init: 3, ld: 9, tr: ['woods', 'regen', 'brave'], cost: 170 },
    ],
    spells: ['ecorce', 'ronces', 'fleches'],
  },
};
// on: 'ally' or 'foe'. fx last until the end of the next round.
export const SPELLS = {
  benediction: { name: 'Bénédiction', mana: 3, on: 'ally', fx: { hit: 1 }, text: 'Une unité alliée touche plus facilement (+1).' },
  soin: { name: 'Main secourable', mana: 4, on: 'ally', heal: 6, text: 'Rend 6 points de vie à une unité, et relève les tombés.' },
  lumiere: { name: 'Trait de lumière', mana: 4, on: 'foe', dice: 10, hit: 3, ap: 1, text: '10 dés, touche sur 3+, armure ennemie réduite de 1.' },
  rage: { name: 'Rage sanglante', mana: 4, on: 'ally', fx: { a: 1 }, text: 'Une unité alliée gagne +1 attaque par combattant.' },
  malediction: { name: 'Malédiction', mana: 3, on: 'foe', fx: { hit: -1 }, text: 'Une unité ennemie touche moins bien (−1).' },
  brasier: { name: 'Brasier', mana: 5, on: 'foe', dice: 7, hit: 3, ap: 1, blast: true, text: '7 dés sur la cible et sur chaque unité voisine, même alliée. Touche sur 3+, armure réduite de 1.' },
  ecorce: { name: 'Peau d’écorce', mana: 3, on: 'ally', fx: { save: 1 }, text: 'Une unité alliée gagne +1 en sauvegarde.' },
  ronces: { name: 'Ronces', mana: 4, on: 'foe', fx: { root: 1 }, text: 'Une unité ennemie au sol ne peut plus se déplacer. Sans effet sur les volants.' },
  fleches: { name: 'Pluie d’étoiles', mana: 4, on: 'foe', dice: 12, hit: 3, ap: 0, text: '12 dés, touche sur 3+.' },
};
// Local guards of the free territories in the conquest, and the monsters that keep the treasures.
export const PLAYABLE = Object.keys(FACTIONS);
FACTIONS.neutre = { name: 'Les Terres libres', short: 'Terres libres', color: '#6d6456', dark: '#2c2822', hero: 'Garde locale', title: 'Défenseurs', motto: '', spells: [],
  units: [
    { k: 'miliciens', name: 'Miliciens', n: 20, hp: 1, a: 1, hit: 4, save: 6, ap: 0, dmg: 1, mv: 4, init: 3, ld: 6, tr: ['pikes'], cost: 6 },
    { k: 'chasseurs', name: 'Chasseurs', n: 12, hp: 1, a: 1, hit: 5, save: 6, ap: 0, dmg: 1, mv: 5, init: 6, ld: 6, tr: ['woods'], cost: 10, r: { a: 1, hit: 4, ap: 0, dmg: 1, rng: 8 } },
    { k: 'mercenaires', name: 'Mercenaires', n: 12, hp: 1, a: 2, hit: 4, save: 4, ap: 1, dmg: 1, mv: 4, init: 5, ld: 7, tr: [], cost: 14 },
    { k: 'cavaliers', name: 'Cavaliers légers', n: 8, hp: 2, a: 2, hit: 4, save: 5, ap: 0, dmg: 1, mv: 8, init: 9, ld: 7, tr: ['charge'], cost: 19 },
    { k: 'ours', name: 'Ours de guerre', n: 4, hp: 4, a: 3, hit: 4, save: 5, ap: 1, dmg: 1, mv: 6, init: 6, ld: 7, tr: ['frenzy'], cost: 34 },
    { k: 'troll', name: 'Troll des montagnes', n: 1, hp: 14, a: 6, hit: 4, save: 4, ap: 2, dmg: 2, mv: 5, init: 2, ld: 8, tr: ['regen', 'fear'], cost: 150 },
    { k: 'vouivre', name: 'Vouivre', n: 1, hp: 12, a: 6, hit: 3, save: 4, ap: 1, dmg: 2, mv: 8, init: 9, ld: 8, tr: ['fly', 'fear'], cost: 155 },
    { k: 'cyclope', name: 'Cyclope', n: 1, hp: 15, a: 5, hit: 4, save: 4, ap: 2, dmg: 3, mv: 5, init: 3, ld: 9, tr: ['fear'], cost: 150 },
  ] };
export const UNITS = Object.fromEntries(Object.values(FACTIONS).flatMap(f => f.units.map(u => [u.k, u])));
// Plain words for the guide: role, good against, weak against.
export const ADVICE = {
  piquiers: ['Le mur', 'les charges : molosses, cerfs, chevaliers.', 'les tirs et les monstres.'],
  arbaletriers: ['Le tir perçant', 'les unités bien protégées, de loin.', 'tout ennemi arrivé au contact.'],
  gardes: ['La ligne solide', 'les tireurs et l’infanterie légère.', 'les armes qui percent l’armure.'],
  chevaliers: ['Le marteau', 'presque tout, après 3 cases d’élan.', 'les piquiers, et les combats qui durent.'],
  griffons: ['Le raid volant', 'les tireurs cachés derrière une ligne.', 'les ennemis nombreux : ils ne sont que deux.'],
  maraudeurs: ['La masse enragée', 'les unités affaiblies ou isolées.', 'le moral : ils fuient facilement.'],
  cracheurs: ['Le feu à courte portée', 'les chevaliers et autres armures.', 'les unités rapides et les tirs lointains.'],
  molosses: ['La meute rapide', 'les tireurs et les unités sans armure.', 'les piquiers et les armures lourdes.'],
  maudits: ['L’enclume', 'l’infanterie : ils ne fuient jamais.', 'les tirs perçants. Ils sont lents.'],
  demon: ['Le monstre volant', 'une unité isolée, qu’il broie seul.', 'plusieurs attaquants le même tour.'],
  lanciers: ['La ligne agile', 'l’infanterie légère, surtout en riposte.', 'les charges et les monstres.'],
  archers: ['Le tir très long', 'presque tout, avant le contact.', 'les volants et la cavalerie.'],
  danselames: ['Les lames rapides', 'l’infanterie, avec 3 attaques chacun.', 'les tirs : ils sont peu nombreux.'],
  cerfs: ['La cavalerie des bois', 'les armures, après 3 cases d’élan.', 'les piquiers, et les combats qui durent.'],
  miliciens: ['Les paysans en armes', 'les charges, grâce à leurs longues armes.', 'presque tout le reste.'],
  chasseurs: ['Les tireurs embusqués', 'les unités sans armure, de loin.', 'la cavalerie et tout contact.'],
  mercenaires: ['Les vétérans', 'les armures, avec leurs hallebardes.', 'les tirs : ils sont lents.'],
  cavaliers: ['Les pillards à cheval', 'les tireurs isolés.', 'les piquiers et les armures.'],
  ours: ['Les bêtes enragées', 'l’infanterie légère. Blessés, ils frappent plus fort.', 'les tirs, avant le contact.'],
  troll: ['La force brute', 'une unité seule. Il guérit chaque tour.', 'plusieurs attaquants le même tour.'],
  vouivre: ['La terreur du ciel', 'vos tireurs, qu’elle atteint en volant.', 'les tirs groupés et les unités blindées.'],
  cyclope: ['Le briseur de rangs', 'les chevaliers et les grosses bêtes.', 'l’infanterie nombreuse. Il frappe peu, mais fort.'],
  ancien: ['Le géant patient', 'l’infanterie. Il se soigne chaque tour.', 'les tirs perçants. Il est lent.'],
};
