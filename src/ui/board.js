// ---- Board
let boardFx = null;
// The country of the battle in a campaign, else the home of the opponent.
const battleTheme = () =>
  campaignBattle
    ? THEME_OF[MAP.terr[campaignBattle.battle.k].group]
    : { chaos: 'ash', elfes: 'forest', royaume: 'meadow' }[battle.heroes[1].f];
function drawBoard() {
  const viewWidth = uprightPhone.matches ? boardWidth() : boardLength(),
    viewHeight = uprightPhone.matches ? boardLength() : boardWidth(),
    themeName = battleTheme();
  $('board').style.setProperty('--ar', viewWidth / viewHeight);
  $('board').innerHTML = `<div id="stage"><canvas id="ground"></canvas>
      <svg id="field" viewBox="0 0 ${viewWidth.toFixed(0)} ${viewHeight.toFixed(0)}" role="img" aria-label="Champ de bataille"><g class="hl" id="hl"></g>
      <g id="units"></g>
      <g id="fx"></g>
      </svg>
      </div>`;
  // The ground is painted once into a picture: animating above it then costs next to nothing.
  const groundImage = new Image(),
    canvas = $('ground'),
    quality = Math.min(2, (devicePixelRatio || 1) * 1.2, 2400 / Math.max(viewWidth, viewHeight));
  canvas.width = viewWidth * quality;
  canvas.height = viewHeight * quality;
  groundImage.onload = async () => {
    const pen = canvas.getContext('2d'),
      bg = ART['fond-' + FOND[themeName]],
      cells = [...battle.terr.keys()]
        .filter(i => ART[DECOR[battle.terr[i]]])
        .sort((a, b) => hexY(a) - hexY(b)),
      xy = cells.map(i => [ART[DECOR[battle.terr[i]]], hexX(i), hexY(i)]);
    await Promise.all([bg, ...xy.map(z => z[0])].filter(Boolean).map(a => a.im.decode().catch(() => {})));
    pen.scale(quality, quality);
    if (bg) {
      pen.save();
      pen.beginPath();
      pen.roundRect(0, 0, viewWidth, viewHeight, 12);
      pen.clip();
      let W = viewWidth,
        H = viewHeight;
      if (viewHeight > viewWidth) {
        pen.translate(viewWidth, 0);
        pen.rotate(Math.PI / 2);
        W = viewHeight;
        H = viewWidth;
      }
      const k = Math.max(W / bg.w, H / bg.h);
      pen.drawImage(bg.im, (W - bg.w * k) / 2, (H - bg.h * k) / 2, bg.w * k, bg.h * k);
      pen.restore();
    }
    pen.drawImage(groundImage, 0, 0, viewWidth, viewHeight);
    for (const [a, x, y] of xy) {
      const k = Math.min(80 / a.w, 72 / a.h);
      pen.fillStyle = '#0003';
      pen.beginPath();
      pen.ellipse(x + 3, y + 20, 32, 11, 0, 0, 7);
      pen.fill();
      pen.drawImage(a.im, x - (a.w * k) / 2, y + 29 - a.h * k, a.w * k, a.h * k);
    }
  };
  groundImage.src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(ground(battle, themeName, hexX, hexY, hexPath, viewWidth, viewHeight));
  // A token: its base, the figures, the number of fighters with a health bar, and the marks of its state.
  const token = unit => {
    const figures = troop(unit.T.k, factionOf(unit), maxHp(unit) / unit.T.hp),
      mirrored = unit.side ? ' transform="scale(-1 1)"' : '';
    return `<g class="unit${hasTrait(unit, 'fly') ? ' flyer' : ''}" id="u${unit.id}" style="${colors(factionOf(unit))}">
      <g class="body">
        <ellipse class="shadow" cx="3" cy="15" rx="31" ry="17"/>
        <ellipse class="coin" cy="12" rx="29" ry="16"/>
        <ellipse class="ring" cy="12" rx="26" ry="13.500"/>
        <g class="troop"${mirrored}><g transform="translate(0 15)">${figures}</g></g>
        <rect class="tag" x="-15" y="18" width="30" height="16" rx="4"/>
        <text y="31"></text>
        <rect class="bar0" x="-15" y="35" width="30" height="3.500" rx="1.700"/>
        <rect class="bar" x="-15" y="35" height="3.500" rx="1.700"/>
        <g class="mk"></g>
      </g>
    </g>`;
  };
  $('units').innerHTML = battle.units.map(token).join('');
  battle.units.forEach(unit => {
    placeToken(unit, unit.pos);
    paintToken(unit);
    if (!unit.w) tokenOf(unit).classList.add('dead');
  });
  sortUnits();
  boardFx = makeFx($('stage'), () => {
    const b = $('stage').getBoundingClientRect(),
      k = Math.min(b.width / viewWidth, b.height / viewHeight);
    return {
      s: k,
      x: (b.width - viewWidth * k) / 2,
      y: (b.height - viewHeight * k) / 2,
      w: viewWidth,
      h: viewHeight,
    };
  });
  boardFx.sky(
    { rain: 'rain', snow: 'snow', ash: 'ash', forest: 'leaves', desert: 'dust', meadow: 'pollen' }[themeName],
  );
}
// Units lower on the screen are drawn in front.
function sortUnits() {
  const g = $('units'),
    want = [...battle.units].sort((a, b) => hexY(a.pos) - hexY(b.pos)).map(tokenOf);
  if (want.some((t, i) => g.children[i] !== t)) g.append(...want);
}
const tokenOf = unit => $('u' + unit.id);
// Moves the token on the screen. The movement itself is a CSS transition.
function placeToken(unit, i) {
  tokenOf(unit).style.transform = `translate(${hexX(i)}px,${hexY(i)}px)`;
}
// Shows the strength and the state of a unit; n and w replace its present numbers while events are played.
function paintToken(unit, n = count(unit), w = unit.w) {
  const token = tokenOf(unit);
  token.querySelector('text').textContent = n;
  token.querySelector('.bar').setAttribute('width', ((30 * w) / maxHp(unit)).toFixed(1));
  const figures = token.querySelectorAll('.spot'),
    standing = w > 0 ? Math.max(1, Math.ceil((figures.length * w) / maxHp(unit))) : 0;
  figures.forEach((x, i) => x.classList.toggle('down', i >= standing));
  const marks = [];
  if (unit.flee) marks.push('flee');
  if (unit.def) marks.push('def');
  for (const f of unit.fx) marks.push(f.v.root ? 'root' : (f.v.hit || 1) < 0 ? 'down' : 'up');
  token.querySelector('.mk').innerHTML = marks
    .map((k, i) => `<g transform="translate(${23 - i * 18} -24)"><circle r="8.500"/>${MARK[k]}</g>`)
    .join('');
  token.classList.toggle('done', unit.done && phase === 'play');
}
// A few words rising from a hex.
function floatText(i, txt, good) {
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  t.setAttribute('transform', `translate(${hexX(i)} ${hexY(i) - 18})`);
  t.innerHTML = `<text class="float${good ? ' good' : ''}">${txt}</text>`;
  $('fx').append(t);
  setTimeout(() => t.remove(), 1150);
}
