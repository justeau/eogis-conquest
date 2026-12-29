// Builds the single file from src/: node build.mjs
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { english, missing } from './tools/lang.mjs';
import { MODULES, strip } from './src/modules.mjs';
import { IMAGES, NOISES, TUNES_FILES, writeOrders } from './tools/orders.mjs';
const d = new URL('./src/', import.meta.url),
  f = n => readFileSync(new URL(n, d), 'utf8');
const font = n =>
  readFileSync(new URL(`vendor/schibsted-grotesk-${n}-wght-normal.woff2`, d)).toString('base64');
// Pictures and sounds of art/ replace the ones made by the code. New originals go in art/source/ (not in the repository) and are prepared here.
const art = new URL('./art/', import.meta.url),
  source = new URL('source/', art),
  files = { img: {}, snd: {} },
  have = new Set(),
  known = new Set(IMAGES.flatMap(g => g[1].map(x => x[0])));
if (existsSync(source))
  try {
    execFileSync(
      'python3',
      [fileURLToPath(new URL('./tools/art.py', import.meta.url)), fileURLToPath(source)],
      { stdio: 'inherit' },
    );
  } catch {
    console.log('Pictures of art/source/ not prepared: python3 and Pillow are needed');
  }
const names = readdirSync(art),
  size = b =>
    b.toString('latin1', 12, 16) === 'VP8X'
      ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
      : b.toString('latin1', 12, 16) === 'VP8 '
        ? [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]
        : (() => {
            throw new Error('unknown WebP format');
          })();
for (const n of names) {
  if (!n.endsWith('.webp')) continue;
  const k = n.slice(0, -5),
    b = readFileSync(new URL(n, art));
  if (!known.has(k)) {
    console.log('Unknown picture name, ignored:', n);
    continue;
  }
  files.img[k] = ['data:image/webp;base64,' + b.toString('base64'), ...size(b)];
  have.add(k);
}
for (const n of names.sort()) {
  const m = /^(.+?)(-\d+)?\.(mp3|ogg|wav|m4a)$/i.exec(n);
  if (!m) continue;
  const b = m[1].toLowerCase(),
    k = NOISES[b]?.[0] || (TUNES_FILES[b] && b);
  if (!k) {
    console.log('Unknown sound name, ignored:', n);
    continue;
  }
  (files.snd[k] ||= []).push(
    `data:audio/${{ mp3: 'mpeg', m4a: 'mp4' }[m[3].toLowerCase()] || m[3].toLowerCase()};base64,` +
      readFileSync(new URL(encodeURIComponent(n), art)).toString('base64'),
  );
  have.add(b);
}
if (existsSync(source)) writeOrders(have);
const parts = {
  APP_CSS:
    [
      ['latin-ext', 'U+0100-02BA,U+1E00-1EFF'],
      ['latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02DC,U+2000-206F,U+2212'],
    ]
      .map(
        ([n, u]) =>
          `@font-face{font-family:"Schibsted Grotesk";font-weight:400 900;unicode-range:${u};src:url(data:font/woff2;base64,${font(n)}) format("woff2")}\n`,
      )
      .join('') + f('style.css'),
  // The modules share one scope in the page, so imports and exports are dropped. The page holds the game in both languages and runs one.
  APP_JS: '',
  // The page can travel alone, so it carries its credits and licences.
  LICENCES: ['CREDITS.md', 'LICENSE', 'src/vendor/schibsted-LICENSE.txt', 'art/GPL-2.0.txt']
    .map(n => readFileSync(new URL(n, import.meta.url), 'utf8'))
    .join('\n\n----------\n\n')
    .replace(/<\/script/gi, ''),
};
const join = turn => MODULES.map(n => turn(n, strip(f(n)))).join('\n'),
  wrap = c => `(()=>{'use strict';\n${c}\n})();`,
  fr = wrap(join((n, c) => c)),
  en = wrap(join(english));
const { untranslated, unused } = missing();
if (untranslated.length) console.log('Texts without English, to add to src/en.mjs:', untranslated);
if (unused.length) console.log('English texts that nothing uses any more:', unused);
for (const c of [fr, en]) new Function(c); // stops here on a syntax error or a name declared twice
parts.APP_JS = `const ART_FILES=${JSON.stringify(files)};
const LANG=(l=>l==='fr'||l==='en'?l:/^fr/i.test(navigator.language||'')?'fr':'en')((()=>{try{return localStorage.getItem('eogis-conquest.lang')}catch{return null}})());document.documentElement.lang=LANG;
if(LANG==='en')${en}\nelse ${fr}`;
const out = f('index.html').replace(
  /\/\*(\w+)\*\//g,
  (m, k) =>
    parts[k] ??
    (() => {
      throw new Error('unknown block ' + k);
    })(),
);
writeFileSync(new URL('./EoGIS-Conquest.html', import.meta.url), out);
new Function(parts.APP_JS);
console.log(
  'EoGIS-Conquest.html',
  Math.round(out.length / 1024),
  'KB,',
  Object.keys(files.img).length,
  'pictures and',
  Object.keys(files.snd).length,
  'sounds',
);
