import { UNITS } from './armies.js';
import { NEIGHBOURS, alive, dist, maxHp, hasTrait, reachableHexes } from './engine.js';
// Five short battles on small boards. Units: [key, models, column, row]. Hints are shown once each, the first that applies.
const foe = (battle, k) => alive(battle, 1).find(u => u.T.k === k),
  isUp = (battle, k) => battle.cur.T.k === k;
const inReach = battle => {
  const R = reachableHexes(battle, battle.cur);
  return alive(battle, 1).some(e => NEIGHBOURS[e.pos].some(n => R.has(n)));
};
const always = () => true;
export const LESSONS = [
  {
    name: 'Premier sang',
    w: 8,
    h: 5,
    wood: [
      [4, 0],
      [4, 4],
    ],
    hill: [],
    rock: [],
    foe: 'chaos',
    us: [['gardes', 14, 0, 2]],
    them: [['maraudeurs', 14, 7, 2]],
    intro: 'Une unité contre une autre, pour apprendre à avancer et à attaquer.',
    hints: [
      [
        battle => !inReach(battle),
        'L’ennemi est trop loin. Les cases claires sont à votre portée. Approchez-vous un peu, ou laissez-le venir avec Défendre : s’il peut vous atteindre, il frappera le premier.',
      ],
      [
        inReach,
        'L’ennemi cerclé est à portée. Touchez-le : le jeu annonce les pertes probables des deux côtés, et rien ne se passe avant votre confirmation.',
      ],
      [
        battle => foe(battle, 'maraudeurs')?.w < 14,
        'Chaque combattant lance ses dés pour toucher, puis la cible lance un dé par touche pour se protéger. Les survivants ripostent. Frapper le premier réduit donc la riposte.',
      ],
      [
        battle => foe(battle, 'maraudeurs')?.w <= 7,
        'Attention : à moitié détruits, les maraudeurs entrent en frénésie et frappent deux fois plus. Mieux vaut les achever vite.',
      ],
    ],
    learnt: [
      'Celui qui frappe le premier subit une riposte plus faible.',
      'L’annonce avant l’attaque vous dit si l’échange est bon.',
    ],
  },
  {
    name: 'Tenir la ligne',
    w: 9,
    h: 6,
    wood: [
      [4, 0],
      [5, 5],
    ],
    hill: [],
    rock: [],
    foe: 'chaos',
    us: [
      ['piquiers', 18, 2, 2],
      ['arbaletriers', 12, 0, 3],
    ],
    them: [
      ['molosses', 6, 8, 1],
      ['maraudeurs', 12, 8, 4],
    ],
    intro: 'Des tireurs fragiles, des piquiers pour les protéger, et des molosses qui chargent.',
    hints: [
      [
        battle => isUp(battle, 'piquiers'),
        'Vos piquiers sont un mur. Une unité qui les charge est frappée en premier et perd son élan. Gardez-les devant les arbalétriers, et choisissez Défendre pour mieux encaisser.',
      ],
      [
        battle =>
          isUp(battle, 'arbaletriers') && alive(battle, 1).some(e => dist(e.pos, battle.cur.pos) === 1),
        'Un ennemi est au contact : vos arbalétriers ne peuvent plus tirer. Éloignez-les, ou faites attaquer cet ennemi par les piquiers.',
      ],
      [
        battle => isUp(battle, 'arbaletriers'),
        'Vos arbalétriers tirent jusqu’à 8 cases, sans aucune riposte. Visez d’abord les molosses : rapides, mais presque sans armure.',
      ],
    ],
    learnt: [
      'Une ligne solide devant, les tireurs derrière.',
      'Les piques arrêtent les charges.',
      'Tirer ne coûte rien tant que personne n’est au contact.',
    ],
  },
  {
    name: 'La charge',
    w: 11,
    h: 6,
    wood: [[5, 0]],
    hill: [[5, 4]],
    rock: [[6, 1]],
    foe: 'chaos',
    us: [
      ['chevaliers', 5, 0, 1],
      ['gardes', 12, 1, 4],
    ],
    them: [
      ['cracheurs', 10, 10, 2],
      ['maraudeurs', 24, 8, 3],
    ],
    intro: 'Vos chevaliers font très mal, à condition de prendre de l’élan.',
    hints: [
      [
        battle => isUp(battle, 'chevaliers') && inReach(battle),
        'À portée ! Après 3 cases parcourues, vos chevaliers chargent : une attaque de plus chacun, et l’armure adverse compte moins. La ligne pointillée montre le chemin.',
      ],
      [
        battle => isUp(battle, 'chevaliers'),
        'Les crache-braise percent les armures, mais seulement jusqu’à 6 cases. Gardez vos chevaliers hors de leur portée, puis chargez d’un seul coup. Attendre permet d’agir plus tard dans le tour.',
      ],
      [
        battle =>
          isUp(battle, 'gardes') &&
          alive(battle, 1).some(e =>
            alive(battle, 0).some(u => u !== battle.cur && dist(u.pos, e.pos) === 1),
          ),
        'Un ennemi est déjà au contact de vos chevaliers. Attaquez-le aussi : pris en tenaille, il est plus facile à toucher.',
      ],
      [
        battle => isUp(battle, 'gardes'),
        'Les grands boucliers des hommes d’armes protègent contre les tirs. Envoyez-les attirer l’ennemi pendant que les chevaliers se placent.',
      ],
    ],
    learnt: [
      'La cavalerie a besoin de 3 cases d’élan.',
      'Attaquer à deux la même cible donne un bonus.',
      'Des tireurs attaqués au contact ne tirent plus.',
    ],
  },
  {
    name: 'Moral et magie',
    w: 10,
    h: 6,
    wood: [[4, 1]],
    hill: [[5, 3]],
    rock: [[4, 5]],
    foe: 'chaos',
    mana: 12,
    us: [
      ['gardes', 12, 1, 2],
      ['arbaletriers', 10, 0, 4],
      ['chevaliers', 4, 0, 0],
    ],
    them: [
      ['maudits', 8, 9, 2],
      ['maraudeurs', 22, 8, 4],
    ],
    intro: 'Votre héroïne entre en jeu. Elle lance un sort par tour, sans faire perdre son action à l’unité.',
    hints: [
      [
        always,
        'Nouveau : la magie. Bénédiction aide à toucher, Main secourable relève des tombés, Trait de lumière frappe à distance. Vous avez 12 points, et un seul sort par tour.',
      ],
      [
        battle => alive(battle).some(u => u.flee),
        'Une unité a fui : elle a perdu d’un coup un quart de ses forces et raté son test de moral. Une unité en fuite ne riposte pas. C’est le moment de l’achever, ou de protéger la vôtre.',
      ],
      [
        battle => foe(battle, 'maudits') && isUp(battle, 'arbaletriers'),
        'Les guerriers maudits sont très bien protégés et ne fuient jamais. Tirez dessus, ou chargez-les : il faut réduire leur armure. Les maraudeurs, eux, paniquent facilement.',
      ],
    ],
    learnt: [
      'Un gros choc vaut mieux que plusieurs petits : il fait fuir.',
      'Une unité en fuite ne riposte pas.',
      'Gardez votre magie pour le bon moment.',
    ],
  },
  {
    name: 'Le démon',
    w: 11,
    h: 7,
    wood: [
      [4, 1],
      [6, 5],
    ],
    hill: [[5, 3]],
    rock: [[5, 0]],
    foe: 'chaos',
    mana: 12,
    us: [
      ['piquiers', 18, 2, 3],
      ['arbaletriers', 10, 0, 3],
      ['chevaliers', 5, 1, 0],
      ['griffons', 2, 1, 6],
    ],
    them: [
      ['demon', 1, 10, 3],
      ['molosses', 8, 9, 1],
      ['maraudeurs', 18, 9, 5],
    ],
    intro: 'Un monstre volant, seul mais terrible. Il faut s’y mettre à plusieurs.',
    hints: [
      [
        battle => foe(battle, 'demon')?.w <= 7,
        'Le démon est blessé : il a perdu la moitié de ses attaques. Achevez-le !',
      ],
      [
        battle =>
          foe(battle, 'demon') && alive(battle, 0).some(u => dist(u.pos, foe(battle, 'demon').pos) === 1),
        'Le démon est au contact. Il ne riposte qu’une fois par tour : attaquez-le d’abord avec une unité solide, puis avec les autres.',
      ],
      [
        battle => isUp(battle, 'griffons'),
        'Vos griffons volent au-dessus de tout. Très mobiles, mais seulement deux : ne les envoyez pas seuls loin des autres.',
      ],
      [
        always,
        'Le démon vole : votre ligne ne l’arrêtera pas. Laissez-le venir et gardez vos unités assez proches pour l’attaquer toutes ensemble.',
      ],
    ],
    learnt: [
      'Contre un monstre, concentrez toutes vos attaques.',
      'Une unité ne riposte qu’une fois par tour.',
      'Vous êtes prêt pour une vraie bataille.',
    ],
  },
];
export const lessonSetup = L => ({
  w: L.w,
  h: L.h,
  mana: L.mana || 0,
  terr: { wood: L.wood, hill: L.hill, rock: L.rock },
  units: [L.us, L.them].flatMap((a, side) =>
    a.map(([k, n, c, r]) => ({ side, T: { ...UNITS[k], n }, c, r })),
  ),
});
