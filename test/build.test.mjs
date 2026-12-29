// The source files, the translation and the built page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { MODULES, strip } from '../src/modules.mjs';
import { english, missing } from '../tools/lang.mjs';
import { FACTIONS, ADVICE, SPELLS } from '../src/rules/armies.js';

const src = new URL('../src/', import.meta.url),
  read = name => readFileSync(new URL(name, src), 'utf8');

test('every source file is listed in src/modules.mjs', () => {
  const files = ['rules', 'ui'].flatMap(dir => readdirSync(new URL(dir, src)).map(f => `${dir}/${f}`));
  assert.deepEqual([...MODULES].sort(), files.sort());
});

test('the game is valid code in both languages, and every text has its English', () => {
  const join = turn => `'use strict';${MODULES.map(n => turn(n, strip(read(n)))).join('\n')}`;
  new Function(join((name, code) => code));
  new Function(join(english));
  assert.deepEqual(missing(), { untranslated: [], unused: [] });
});

test('every unit has a symbol, advice and a picture or a drawing', () => {
  const icons = read('ui/icons.js'),
    figures = read('ui/figures.js');
  for (const u of Object.values(FACTIONS).flatMap(f => f.units)) {
    assert.ok(ADVICE[u.k], `${u.k}: no line in ADVICE, rules/armies.js`);
    assert.match(icons, new RegExp(`\\b${u.k}:`), `${u.k}: no symbol in ui/icons.js`);
    const picture = existsSync(new URL(`../art/${u.k}.webp`, import.meta.url));
    assert.ok(picture || figures.includes(`${u.k}:`), `${u.k}: neither picture in art/ nor drawing`);
  }
});

test('every spell of an army exists and is shown', () => {
  const staging = read('ui/staging.js');
  for (const k of Object.values(FACTIONS).flatMap(f => f.spells || [])) {
    assert.ok(SPELLS[k], k);
    assert.match(staging, new RegExp(`\\b${k}\\(`), `${k}: not in SHOW_SPELL, ui/staging.js`);
  }
});

test('the built page is up to date', () => {
  const page = readFileSync(new URL('../EoGIS-Conquest.html', import.meta.url), 'utf8');
  for (const name of MODULES)
    assert.ok(page.includes(strip(read(name)).trim()), `${name} changed: run npm run build`);
});
