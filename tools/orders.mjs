// The list of pictures and sounds the game accepts, with the text to give to an image or sound generator. Writes art/source/COMMANDES.html.
import { writeFileSync } from 'node:fs';
const STYLE =
  'Hand-painted fantasy strategy video game unit art, digital painting with visible brush strokes, adult dark heroic fantasy, realistic proportions, battle-worn gritty details, bold readable silhouette, clear light and shadow, light from the upper left. A living character, not a toy, not a figurine, no display base.';
const CUT =
  'Whole body visible from head to feet, side view turned towards the right side of the image, dynamic pose, the entire weapon inside the picture. One single subject, isolated on a perfectly flat uniform bright magenta background, no ground, no dust, no cast shadow, no text.';
const K = 'Human kingdom, deep blue and steel with small gold details.',
  C = 'Chaos legion, blackened iron, dark red cloth, bone and horns.',
  N = 'Free lands folk, earthy brown, grey and ochre, worn leather and fur.',
  L = 'Wood elf court, dark green and silver, leaf-shaped armour.';
const unit = (k, name, side, t) => [
  k,
  name,
  `${t} ${side} ${STYLE} ${side === C ? CUT.replace('magenta', 'green') : CUT}`,
];
const land = (k, name, t) => [
  'fond-' + k,
  name,
  `${t} Flat ground texture for a fantasy strategy game, orthographic view exactly from above like a carpet, the same ground evenly covering the entire image from edge to edge, soft even daylight, medium brightness, hand-painted digital art, soft low contrast. Landscape format.`,
];
const thing = (k, name, t) => [
  'decor-' + k,
  name,
  `${t} Hand-painted fantasy strategy video game scenery, digital painting, gritty, muted natural colours, light from the upper left. Seen from slightly above, single subject, isolated on a perfectly flat uniform bright magenta background, no cast shadow, no text.`,
];
const scene = (k, name, t) => [
  'fond-menu-' + k,
  name,
  `${t} Hand-painted fantasy strategy video game art, realistic digital painting with visible brush strokes, gritty, muted natural colours, cinematic light. No text.`,
];
const sheet = (...a) => land(...a).map((x, i) => (i ? x : x.replace('fond-', 'fond-carte-')));
const badge = (k, name, t, bg = 'magenta') => [
  k,
  name,
  `${t} Hand-painted fantasy strategy video game interface art, rich detailed digital painting, crisp bold shapes readable at small size, light from the upper left, front view, centred. Isolated on a perfectly flat uniform bright ${bg} background, no cast shadow.`,
];
const town = (k, name, t) => [
  'carte-' + k,
  name,
  `${t} Hand-painted fantasy strategy video game scenery, realistic digital painting with visible brush strokes, gritty weathered details, muted natural colours, light from the upper left, seen from slightly above. One single compact subject isolated on a perfectly flat uniform bright magenta background, no cast shadow, no text.`,
];
export const IMAGES = [
  [
    'Royaume',
    [
      unit(
        'piquiers',
        'Piquiers',
        K,
        'A medieval pikeman in a kettle helmet and padded gambeson, holding a long pike.',
      ),
      unit(
        'arbaletriers',
        'Arbalétriers',
        K,
        'A hooded medieval soldier in a blue gambeson and steel kettle helmet, holding a heavy crossbow at the hip with both hands, the crossbow pointing to the right: short thick wooden stock with a trigger, small steel prod mounted flat across its front end, a stubby bolt on top. Large rectangular blue shield strapped on the back.',
      ),
      unit(
        'gardes',
        'Hommes d’armes',
        K,
        'A man-at-arms in full plate with a great helm, longsword and kite shield.',
      ),
      unit(
        'chevaliers',
        'Chevaliers',
        K,
        'A medieval knight in shining steel plate armour and blue surcoat charging on a galloping brown warhorse covered with a blue and gold caparison, holding a very long wooden jousting lance pointed forward.',
      ),
      unit(
        'griffons',
        'Griffons',
        'Small blue saddle cloth with gold edge.',
        'A giant bald eagle with four legs: white feathered eagle head with a big hooked yellow beak and piercing eyes, wide brown feathered wings raised high, brown feathered chest, yellow scaly front talons, and the tawny short-haired back body, hind paws and tail of a big cat. Heraldic hippogriff-like creature, screeching with its beak open, leaping.',
      ),
    ],
  ],
  [
    'Chaos',
    [
      unit(
        'maraudeurs',
        'Maraudeurs',
        C,
        'A savage bare-chested barbarian marauder with war paint, a two-handed axe and a round shield on the back.',
      ),
      unit(
        'cracheurs',
        'Crache-braise',
        C,
        'A sinister hooded fire cultist with an iron mask, holding a staff topped with a burning brazier.',
      ),
      unit(
        'molosses',
        'Molosses',
        'Chaos beast, spiked iron collar.',
        'A ferocious black hellhound, huge muscular mastiff with short dark fur, bare scarred skin, glowing red eyes, a ridge of bone spikes along the back, running with open jaws full of fangs.',
      ),
      unit(
        'maudits',
        'Guerriers maudits',
        C,
        'A massive cursed warrior in black spiked plate armour, horned helmet, heavy mace and spiked shield.',
      ),
      unit(
        'demon',
        'Démon cornu',
        C,
        'A towering muscular horned demon with dark red skin, two huge spread bat wings, holding a gigantic two-handed battle axe, roaring.',
      ),
    ],
  ],
  [
    'Elfes',
    [
      unit(
        'lanciers',
        'Lanciers',
        L,
        'An elven spearman with pointed ears and long blond hair flowing under an open silver winged helmet, green cloak, thrusting a long spear with a leaf-shaped blade forward to the right, tall leaf-shaped green shield.',
      ),
      unit(
        'archers',
        'Archers',
        L,
        'An elven archer with pointed ears and long blond hair, green hooded cloak, drawing a tall longbow with an arrow aimed to the right, quiver on the back.',
      ),
      unit(
        'danselames',
        'Danse-lames',
        L,
        'An agile elven blade dancer with two curved swords, in a fighting pose, dark grey and silver leather armour, long white hair.',
      ),
      unit(
        'cerfs',
        'Chevaucheurs de cerfs',
        L,
        'An elven rider with a lance on a great armoured stag with wide antlers, charging.',
      ),
      unit(
        'ancien',
        'Ancien des bois',
        'Moss, ivy and green leaves.',
        'A treant, a gigantic living oak tree walking on two thick root legs, body made of a gnarled tree trunk with rough bark, a stern old face carved in the bark, long branch arms with twig fingers, a crown of leafy branches on top of the head.',
      ),
    ],
  ],
  [
    'Terres libres',
    [
      unit(
        'miliciens',
        'Miliciens',
        N,
        'A sturdy bearded peasant militiaman in a patched brown gambeson and leather cap, holding a long billhook with both hands.',
      ),
      unit(
        'chasseurs',
        'Chasseurs',
        N,
        'A lean hunter in a grey fur-trimmed cloak and leather hood, drawing a wooden hunting bow, quiver at the hip.',
      ),
      unit(
        'mercenaires',
        'Mercenaires',
        N,
        'A scarred veteran mercenary in a dented steel breastplate and ochre padded sleeves, open helmet, swinging a great halberd.',
      ),
      unit(
        'cavaliers',
        'Cavaliers légers',
        N,
        'A light horseman in a fur hat and leather lamellar armour with a curved sabre raised, on a galloping bay horse.',
      ),
      unit(
        'ours',
        'Ours de guerre',
        N,
        'A huge brown war bear wearing a studded leather harness, roaring, walking forward on four paws.',
      ),
      unit(
        'troll',
        'Troll des montagnes',
        N,
        'A towering grey-skinned mountain troll with mossy shoulders, long arms, big nose and tusks, a fur loincloth, dragging a tree trunk as a club.',
      ),
      unit(
        'vouivre',
        'Vouivre',
        N,
        'A wyvern with bronze scales, two legs, large open leathery wings, long barbed tail, horned head breathing a wisp of smoke.',
      ),
      unit(
        'cyclope',
        'Cyclope',
        N,
        'A giant one-eyed cyclops with a single big eye in the middle of the forehead, bald, muscular, goat-skin tunic, lifting a massive stone hammer.',
      ),
    ],
  ],
  [
    'Héros',
    [
      unit(
        'heros-royaume',
        'Aliénor de Hautegarde',
        K,
        'A noble woman grand marshal with a proud face, bare head and braided auburn hair, in ornate plate armour with a blue cape, on a white warhorse, carrying a tall blue war banner with a gold shield emblem.',
      ),
      unit(
        'heros-chaos',
        'Vharok le Sans-Aube',
        C,
        'A terrifying warlord in black horned armour on a black demonic horse, carrying a tattered dark red banner.',
      ),
      unit(
        'heros-elfes',
        'Ysaël Feuille-d’Argent',
        L,
        'An elven sorceress noble riding a great white stag, long silver hair, green banner with a silver leaf.',
      ),
      unit(
        'heros-neutre',
        'Chef de garnison',
        'Free militia, brown leather and grey iron.',
        'A veteran garrison captain on foot with a kettle helmet, sword and plain ochre banner.',
      ),
    ],
  ],
  [
    'Champs de bataille',
    [
      land(
        'prairie',
        'Prairie',
        'Short green meadow grass with small patches of bare earth and a few tiny pale flowers.',
      ),
      land(
        'pluie',
        'Lande humide',
        'Wet dark green moss and grass mixed with brown mud and small shallow puddles.',
      ),
      land(
        'neige',
        'Neige',
        'Fresh white and pale blue snow with soft wind ripples and a few tufts of dry grass.',
      ),
      land(
        'foret',
        'Sous-bois',
        'Forest soil with green moss, brown earth and scattered ochre fallen leaves.',
      ),
      land('cendres', 'Terre brûlée', 'Cracked grey dry earth covered with pale ash and small dark pebbles.'),
      land(
        'desert',
        'Terre sèche',
        'Pale sandy dry earth with fine cracks, small stones and sparse yellow grass tufts.',
      ),
    ],
  ],
  [
    'Obstacles',
    [
      thing('bois', 'Bois', 'A small dense clump of dark trees.'),
      thing('rocher', 'Rocher', 'A jagged impassable grey rock outcrop.'),
      thing('colline', 'Colline', 'A low grassy hill with a flat top, wide and gentle.'),
    ],
  ],
  [
    'Carte d’Europe',
    [
      town(
        'cite-royaume',
        'Cité du Royaume',
        'A fortified medieval royal city: white stone castle with tall round towers, blue conical slate roofs, thick walls and a gate.',
      ),
      town(
        'cite-chaos',
        'Cité du Chaos',
        'A dark evil fortress: black jagged iron towers with spikes, glowing red windows, horned gate, dark stone walls.',
      ),
      town(
        'cite-elfes',
        'Cité des Elfes',
        'An elven city: slender silver-white curved towers with green leaf-shaped roofs entwined with great living trees.',
      ),
      town(
        'cite-neutre',
        'Cité libre',
        'A fortified medieval free town: grey stone keep, square towers with brown tiled roofs, thick walls and a wooden gate.',
      ),
      town(
        'village',
        'Village',
        'A small medieval village: three timber-framed houses with thatched and red tiled roofs around a little stone chapel.',
      ),
      town(
        'montagne',
        'Montagnes',
        'A compact range of steep jagged grey rocky alpine mountains with snow-covered peaks and deep shadowed ridges.',
      ),
      town('sapins', 'Sapins', 'A small clump of five tall dark fir trees dusted with a little snow.'),
      town('chenes', 'Chênes', 'A dense small grove of five old leafy oak trees with dark green foliage.'),
      town(
        'bateau',
        'Bateau',
        'A medieval cog sailing ship seen from the side, sailing to the right, one large cream square sail, wooden hull, small pennant.',
      ),
      town(
        'serpent',
        'Serpent de mer',
        'A dark teal sea dragon rising out of the water, long scaled neck and horned dragon head turned to the right, two humps of its scaled back behind it, white foam at the base.',
      ),
      sheet('mer', 'Mer', 'Deep teal blue sea water with small gentle regular waves.'),
      sheet(
        'terre',
        'Terres',
        'Soft olive green dry grassland with faint pale ochre patches, very even and quiet.',
      ),
    ],
  ],
  [
    'Blasons, titre et icônes',
    [
      badge(
        'blason-royaume',
        'Blason du Royaume',
        'A heraldic heater shield: polished steel rim, deep blue enamel field, large embossed golden cross with a small crown above it.',
      ),
      badge(
        'blason-chaos',
        'Blason du Chaos',
        'A heraldic emblem: menacing blackened iron horned helmet with glowing red eye slits, mounted on a jagged dark red spiked round shield.',
        'green',
      ),
      badge(
        'blason-elfes',
        'Blason des Elfes',
        'A heraldic leaf-shaped shield: dark green enamel field with silver filigree rim, a majestic embossed silver stag head with great branching antlers facing forward.',
      ),
      badge(
        'blason-neutre',
        'Blason des Terres libres',
        'A round wooden shield with iron rim and boss, worn ochre and brown paint, two crossed billhooks embossed in bronze.',
      ),
      badge('icone-or', 'Or', 'A small pile of thick shiny gold medieval coins.'),
      badge(
        'icone-magie',
        'Magie',
        'A glowing bright blue faceted magic crystal in a small silver claw setting.',
      ),
      badge(
        'titre-barre',
        'Titre sur une ligne',
        'A very wide thin logo: the words "EoGIS Conquest" written side by side on one single horizontal line, both words next to each other, small letters compared to the image width, wide empty margins above and below, elegant medieval fantasy lettering in embossed polished gold metal with dark engraved outline.',
      ),
      badge(
        'titre',
        'Titre du jeu',
        'The game title "EoGIS Conquest" written on one single straight horizontal line in large elegant medieval fantasy lettering, embossed polished gold metal letters with dark engraved outline, a thin sword lying horizontally under the words.',
      ),
    ],
  ],
  [
    'Menus',
    [
      scene(
        'horizon',
        'Arrière-plan de l’accueil',
        'A vast panoramic landscape at dusk seen from a high cliff: a winding river valley with distant walled medieval cities whose windows glow, a white castle on a rock at the far left, a black volcanic citadel with embers at the far right, ancient silver-green forest and snowy mountains on the horizon, a huge cloudy sky in deep blue and warm gold, a griffin gliding far away, quiet empty dark centre.',
      ),
      scene(
        'campagne',
        'La Guerre des Sept Cités',
        'A candlelit war table seen from the side at low angle: an old painted parchment map spread over it, exactly seven small golden miniature castles standing on the map in two rows, four castles in the back row and three castles in the front row, a steel gauntlet at the right edge of the table, behind the table three hanging war banners side by side, one blue, one dark red, one green, warm candle light, dark stone hall.',
      ),
      scene(
        'bataille',
        'Bataille libre',
        'Two medieval fantasy armies clashing in a wide field: knights in blue and steel on the left charging into black armoured horned warriors on the right, raised swords, lances and shields, dust and sparks, stormy golden light.',
      ),
      scene(
        'entrainement',
        'Entraînement',
        'A castle training yard in soft morning light: a young squire in a padded blue tunic practising with a sword against a wooden training dummy, an old knight watching with crossed arms, archery targets and a rack of spears beside a stone wall.',
      ),
      scene(
        'accueil',
        'Accueil',
        'Epic medieval fantasy key art: on the left knights in blue and steel with banners, on the right a horde of black armoured horned warriors under a red glowing sky, in the distance a great white castle on a hill in golden evening light, dark empty misty valley in the foreground.',
      ),
      scene(
        'royaume',
        'Bannière du Royaume',
        'A noble army of knights with blue banners in front of a white stone castle, golden morning light.',
      ),
      scene(
        'chaos',
        'Bannière du Chaos',
        'A horde of black armoured horned warriors with red banners before a burning black fortress, dark smoky sky, embers.',
      ),
      scene(
        'elfes',
        'Bannière des Elfes',
        'Elven archers in green cloaks among giant silver trees, soft green light in the mist.',
      ),
      scene(
        'victoire',
        'Victoire',
        'Victorious medieval soldiers raising swords and banners on a hill at sunrise, golden light.',
      ),
      scene(
        'defaite',
        'Défaite',
        'Abandoned battlefield at dusk, torn banner planted in the mud, broken shields, ravens, cold grey rain.',
      ),
      scene(
        'parchemin',
        'Parchemin',
        'Close-up of a plain empty sheet of old light beige parchment filling the whole picture, very even soft texture, faint fibres and stains.',
      ),
      scene(
        'cuir',
        'Cuir',
        'Close-up of plain dark blue-black worn leather filling the whole picture, very even fine grain, faint scratches.',
      ),
    ],
  ],
];
// file name: [key in src/audio.js, name, order]
const DRY = 'Realistic foley, dry, close, no music, no voice-over.';
export const NOISES = {
  epee: [
    'clang',
    'Choc d’épées',
    `Medieval sword fight, two or three heavy blade strikes on steel and wooden shields, short, dull and brutal, no long ringing. 0.8 second. ${DRY}`,
  ],
  parade: [
    'parry',
    'Coup paré',
    `Sword blow blocked by a wooden shield with an iron rim. 0.4 second. ${DRY}`,
  ],
  coup: [
    'thud',
    'Coup reçu',
    `Heavy weapon hitting leather and body armour, dull impact. 0.4 second. ${DRY}`,
  ],
  mort: [
    'fall',
    'Unité détruite',
    `Armoured soldiers falling on the ground, short death groans. 1 second. ${DRY}`,
  ],
  fleches: ['arrow', 'Volée de flèches', `Volley of arrows released and whistling past. 0.8 second. ${DRY}`],
  pas: [
    'steps',
    'Pas de troupe',
    `Small group of armoured soldiers taking two steps on earth. 0.4 second. ${DRY}`,
  ],
  galop: ['gallop', 'Galop', `Warhorses galloping on earth, very short extract. 0.5 second. ${DRY}`],
  ailes: ['wings', 'Ailes', `One powerful flap of huge wings. 0.5 second. ${DRY}`],
  morsure: ['bite', 'Morsure', `Large beast snarling and biting. 0.6 second. ${DRY}`],
  rugissement: ['roar', 'Rugissement', `Deep roar of a giant demon. 1.5 second. ${DRY}`],
  feu: ['fire', 'Feu', `Burst of flames, whoosh and crackle. 1 second. ${DRY}`],
  explosion: ['boom', 'Explosion', `Fireball exploding, deep boom with debris. 1.2 second. ${DRY}`],
  cor: [
    'warhorn',
    'Cor de guerre',
    'Ancient war horn calling an army to battle, deep, echo in a valley. 3 seconds. No music.',
  ],
  bataille: [
    'clash',
    'Bataille au loin',
    'Distant medieval battle, shouts and weapons, muffled. 1.5 second.',
  ],
  fuite: ['panic', 'Fuite', 'Frightened soldiers shouting and running away. 1 second.'],
  ralliement: ['rally', 'Ralliement', 'Group of warriors giving one war cry together. 1 second.'],
  magie: ['bless', 'Bénédiction', 'Soft warm magical swell, choir-like breath, no bells. 1.5 second.'],
  soin: ['heal', 'Soin', 'Gentle healing magic, airy shimmer, no bells. 1.2 second.'],
  lumiere: [
    'light',
    'Trait de lumière',
    'Beam of holy light striking down, airy surge then impact. 1 second.',
  ],
  malediction: ['curse', 'Malédiction', 'Dark curse, reversed whispers and low rumble. 1.5 second.'],
  rage: ['rage', 'Rage', 'Horde of barbarians roaring with war drums. 1.5 second.'],
  ronces: ['thorns', 'Ronces', 'Roots and brambles cracking and growing fast. 1 second.'],
  des: ['dice', 'Dés', 'Wooden dice rolling on a wooden table. 0.6 second.'],
  pieces: ['coin', 'Or', 'Small leather purse of coins put on a table, muffled. 0.5 second.'],
  victoire: ['win', 'Victoire', 'Short triumphant medieval brass and drums. 4 seconds.'],
  defaite: ['lose', 'Défaite', 'Short mournful horn and low drum, defeat. 4 seconds.'],
  'pluie-etoiles': ['stars', 'Pluie d’étoiles', `Many magic arrows falling from the sky. 0.8 second. ${DRY}`],
  hache: ['axe', 'Coup de hache', `Heavy axe chop into a wooden shield. 0.6 second. ${DRY}`],
  lance: ['spear', 'Coup de lance', `Spear thrust piercing leather. 0.6 second. ${DRY}`],
  masse: ['mace', 'Coup de masse', `Heavy mace crushing armour. 0.6 second. ${DRY}`],
  griffes: ['claws', 'Coup de griffes', `Large claws slashing. 0.6 second. ${DRY}`],
  branches: ['branches', 'Coup de branches', `Heavy branches creaking and striking. 0.6 second. ${DRY}`],
  dague: ['dagger', 'Coup de dague', `Quick dagger stab. 0.6 second. ${DRY}`],
  arbalete: ['bolt', 'Tir d’arbalète', `Crossbow released. 0.6 second. ${DRY}`],
  'cri-griffon': ['screech', 'Cri de griffon', `Giant eagle screech. 0.6 second. ${DRY}`],
  'blesse-ours': ['hurt-bear', 'Blessé : ours', `Pain roar of a huge bear. 0.6 second. ${DRY}`],
  'mort-ours': ['die-bear', 'Mort : ours', `Dying roar of a huge bear. 0.6 second. ${DRY}`],
  'blesse-troll': ['hurt-troll', 'Blessé : troll', `Pain roar of a mountain troll. 0.6 second. ${DRY}`],
  'mort-troll': ['die-troll', 'Mort : troll', `Dying roar of a mountain troll. 0.6 second. ${DRY}`],
  'blesse-vouivre': ['hurt-wyvern', 'Blessé : vouivre', `Pain roar of a wyvern. 0.6 second. ${DRY}`],
  'mort-vouivre': ['die-wyvern', 'Mort : vouivre', `Dying roar of a wyvern. 0.6 second. ${DRY}`],
  'blesse-homme': ['hurt-man', 'Blessé : homme', `Short pain cry of a soldier. 0.6 second. ${DRY}`],
  'mort-homme': ['die-man', 'Mort : homme', `Dying cry of a soldier. 0.6 second. ${DRY}`],
  'blesse-elfe': ['hurt-elf', 'Blessé : elfe', `Short pain cry of a elven warrior. 0.6 second. ${DRY}`],
  'mort-elfe': ['die-elf', 'Mort : elfe', `Dying cry of a elven warrior. 0.6 second. ${DRY}`],
  'blesse-barbare': [
    'hurt-brute',
    'Blessé : barbare',
    `Short pain cry of a savage barbarian. 0.6 second. ${DRY}`,
  ],
  'mort-barbare': ['die-brute', 'Mort : barbare', `Dying cry of a savage barbarian. 0.6 second. ${DRY}`],
  'blesse-cheval': ['hurt-horse', 'Blessé : cheval', `Short pain cry of a warhorse. 0.6 second. ${DRY}`],
  'mort-cheval': ['die-horse', 'Mort : cheval', `Dying cry of a warhorse. 0.6 second. ${DRY}`],
  'blesse-griffon': [
    'hurt-griffin',
    'Blessé : griffon',
    `Short pain cry of a giant eagle. 0.6 second. ${DRY}`,
  ],
  'mort-griffon': ['die-griffin', 'Mort : griffon', `Dying cry of a giant eagle. 0.6 second. ${DRY}`],
  'blesse-demon': ['hurt-demon', 'Blessé : demon', `Short pain cry of a huge demon. 0.6 second. ${DRY}`],
  'mort-demon': ['die-demon', 'Mort : demon', `Dying cry of a huge demon. 0.6 second. ${DRY}`],
  'blesse-arbre': [
    'hurt-tree',
    'Blessé : arbre',
    `Short pain cry of a wooden tree giant. 0.6 second. ${DRY}`,
  ],
  'mort-arbre': ['die-tree', 'Mort : arbre', `Dying cry of a wooden tree giant. 0.6 second. ${DRY}`],
  'blesse-molosse': [
    'hurt-hound',
    'Blessé : molosse',
    `Short pain cry of a monstrous hound. 0.6 second. ${DRY}`,
  ],
  'mort-molosse': ['die-hound', 'Mort : molosse', `Dying cry of a monstrous hound. 0.6 second. ${DRY}`],
};
export const TUNES_FILES = {
  'musique-carte': [
    'Musique de la carte',
    'Calm medieval fantasy exploration music, lute, low strings, wooden flute, wide landscape feeling, instrumental, seamless loop, 90 seconds.',
  ],
  'musique-bataille': [
    'Musique de bataille',
    'Dark epic medieval battle music, war drums, low strings, horns, tense but not overwhelming, instrumental, seamless loop, 90 seconds.',
  ],
};
export function writeOrders(have) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'),
    card = (file, name, t) =>
      `<li${have.has(file.split('.')[0]) ? ' class="ok"' : ''}><div><b>${name}</b><code>${file}</code><button>Copier</button></div><p lang="en">${esc(t)}</p></li>`;
  const sec = (t, a) => `<h3>${t}</h3><ul>${a.join('')}</ul>`;
  writeFileSync(
    new URL('../art/source/COMMANDES.html', import.meta.url),
    `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Images et sons à fournir</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:900px;margin:auto;padding:20px;background:#14252c;color:#f0eadb}h3{margin:28px 0 8px;color:#dfb452}ul{list-style:none;padding:0;margin:0}li{border:1px solid #3a525b;border-radius:8px;padding:10px 14px;margin:8px 0}li div{display:flex;gap:12px;align-items:center;flex-wrap:wrap}li p{margin:6px 0 0;font-size:14px;color:#b9c4c2}code{color:#ffe9a8;user-select:all}button{margin-left:auto;font:inherit;padding:5px 14px;border:0;border-radius:6px;background:#a8176f;color:#fff;cursor:pointer}.ok{border-color:#6fbf73}.ok b::after{content:" (reçu)";color:#8fe09b}</style>
<h1>Images et sons à fournir</h1><ol><li>Copiez le texte, donnez-le à votre IA d’images ou de sons.</li><li>Enregistrez le résultat sous le nom indiqué : les images dans <code>art/source</code> (PNG, JPG ou WebP), les sons dans <code>art</code> (MP3, OGG ou WAV).</li><li>Dans le dossier du jeu, lancez <code>node build.mjs</code>. Le fond uni, rose ou vert, est retiré et la taille ajustée automatiquement.</li></ol>
<p><b>Rien n’est obligatoire :</b> ce qui manque garde sa version actuelle. Commencez par une seule unité ; quand son style vous plaît, joignez cette image à chaque demande suivante en ajoutant « same style as the attached image ».</p>
<h2>Images</h2>${IMAGES.map(([t, a]) =>
      sec(
        t,
        a.map(([k, n, p]) => card(k + '.png', n, p)),
      ),
    ).join('')}
<h2>Sons</h2><p>Pour plusieurs versions d’un même bruit, ajoutez un numéro : <code>epee-1.mp3</code>, <code>epee-2.mp3</code>. Le jeu les tire au hasard.</p>${sec(
      'Bruitages',
      Object.entries(NOISES).map(([k, [, n, p]]) => card(k + '.mp3', n, p)),
    )}${sec(
      'Musiques',
      Object.entries(TUNES_FILES).map(([k, [n, p]]) => card(k + '.mp3', n, p)),
    )}
<script>document.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const p=b.closest('li').querySelector('p');try{await navigator.clipboard.writeText(p.innerText)}catch{const r=document.createRange();r.selectNodeContents(p);const s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand('copy')}b.textContent='Copié';setTimeout(()=>b.textContent='Copier',1200)}</script></html>`,
  );
}
