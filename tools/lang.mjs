// English version of the game. The source keeps its French texts; this finds every text inside the code's strings and swaps it with src/en.mjs.
// Splits code into plain code and text. `each(text, start, end)` gets every text a player could read: words between tags, titles and labels.
export function texts(code) {
  const out = [],
    n = code.length;
  let i = 0,
    prev = '';
  const html = (from, to, st) => {
    // st.tag: inside a tag, kept from one part of a template to the next
    let p = from;
    const push = (a, b) => {
      const s = code.slice(a, b),
        l = s.length - s.trimStart().length,
        t = s.trim();
      if (/\p{L}/u.test(t)) out.push({ t, a: a + l, b: a + l + t.length });
    };
    while (p < to) {
      if (st.tag) {
        let q = p;
        while (q < to && code[q] !== '>') q++;
        for (const m of code.slice(p, q).matchAll(/(?:title|aria-label|alt)="([^"]+)/g))
          push(p + m.index + m[0].length - m[1].length, p + m.index + m[0].length);
        if (q < to) {
          st.tag = false;
          q++;
        }
        p = q;
      } else {
        let q = p;
        while (q < to && !(code[q] === '<' && /[a-z/!]/i.test(code[q + 1] || ''))) q++;
        push(p, q);
        if (q < to) st.tag = true;
        p = q;
      }
    }
  };
  const run = stop => {
    // plain code, up to the closing brace of a template hole
    let depth = 0;
    while (i < n) {
      const c = code[i];
      if (c === '/' && code[i + 1] === '/') {
        while (i < n && code[i] !== '\n') i++;
        continue;
      }
      if (c === '/' && code[i + 1] === '*') {
        i = code.indexOf('*/', i) + 2;
        continue;
      }
      if (c === "'" || c === '"') {
        const a = ++i;
        while (code[i] !== c) i += code[i] === '\\' ? 2 : 1;
        html(a, i, { tag: false });
        i++;
        prev = 'x';
        continue;
      }
      if (c === '`') {
        i++;
        const st = { tag: false };
        let a = i;
        while (code[i] !== '`') {
          if (code[i] === '\\') i += 2;
          else if (code[i] === '$' && code[i + 1] === '{') {
            html(a, i, st);
            i += 2;
            prev = '(';
            run(true);
            a = i;
          } else i++;
        }
        html(a, i, st);
        i++;
        prev = 'x';
        continue;
      }
      if (c === '/' && /[(,=:[!&|?{};>+\-*%~^]|^$/.test(prev)) {
        i++;
        let set = false;
        while (code[i] !== '/' || set) {
          if (code[i] === '\\') i++;
          else if (code[i] === '[') set = true;
          else if (code[i] === ']') set = false;
          i++;
        }
        i++;
        while (/[a-z]/.test(code[i])) i++;
        prev = 'x';
        continue;
      }
      if (c === '{') depth++;
      if (c === '}') {
        if (stop && !depth) {
          i++;
          return;
        }
        depth--;
      }
      if (!/\s/.test(c)) prev = c;
      i++;
    }
  };
  run(false);
  return out;
}

import { PHRASES, WORDS } from '../src/en.mjs';
const SAME = [
    'Langue / Language',
    'Français',
    'English',
    'Bring',
    'Move',
    'An enemy army is a threat. Bring',
  ],
  used = new Set(),
  left = [];
// Looks like French: accents, French apostrophes or small French words. Names of files, sounds and drawings are single plain words.
const FRENCH =
  /[àâçèêëîïôùûœÀÉÊÎÔ]|(^|\s)(le|la|les|des|une?|du|de|et|est|vous|votre|vos|pour|avec|dans|sur|par|qui|que|au|aux)(\s|$)|[ldnsc]’/i;
export function english(file, code) {
  for (const [f, a, b] of PHRASES)
    if (f === file) {
      if (!code.includes(a)) throw new Error(`English: "${a}" is no longer in ${file}`);
      code = code.replaceAll(a, () => b);
    }
  let out = '',
    p = 0;
  for (const { t, a, b } of texts(code)) {
    const k = t.replace(/[\u00a0\u202f]/g, ' '),
      w = Object.hasOwn(WORDS, k) ? WORDS[k] : null;
    if (w != null) used.add(k);
    else if (SAME.includes(t)) {
      /* already right */
    } else if (FRENCH.test(t) || (/^\p{Lu}\p{Ll}/u.test(t) && t.length < 200)) left.push(`${file}: ${t}`);
    let gap = code.slice(p, a);
    if (w?.startsWith(':')) gap = gap.trimEnd();
    out += gap + (w ?? t);
    p = b;
  }
  // French puts a space before a colon, English does not.
  return (out + code.slice(p)).replace(/(<\/b>|<\/strong>|\}|\w) : (?=\$\{|<)/g, '$1: ');
}
// To call once every file went through english(): texts without a translation, and translations that no text uses.
export const missing = () => ({
  untranslated: [...new Set(left)],
  unused: Object.keys(WORDS).filter(k => !used.has(k)),
});
