// The acts check: what acts.json must hold beyond its entries' words, for
// every page to take its keys and fill its words (specs/act-words-and-keys).
// `validateActs` answers each failure of a parsed acts.json, each naming
// the entries it found it in; scripts/acts.test.ts runs it on the file as
// the package holds it and on a table of copies that depart.

// The browser's names for the keys that are not a character, as
// `KeyboardEvent.key` gives them. A character key's name is the character.
const named = new Set([
  'Enter',
  'Escape',
  'Tab',
  'Backspace',
  'Delete',
  'Insert',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`),
]);

// The placeholders a page fills: the paragraph's number, the key's name
// and the time left.
const placeholders = new Set(['{n}', '{key}', '{time}']);

/** Whether `key` is the browser's name for a key, or `Mod+` and one. */
export function isKeyName(key: string): boolean {
  const base = key.startsWith('Mod+') ? key.slice(4) : key;
  return [...base].length === 1 || named.has(base);
}

type Json = null | boolean | number | string | Json[] | { [field: string]: Json };

// The entry a path of the file is in: an act by its name, a move of the
// cursor as `cursor.<move>`, or the wait.
function entry(path: string[]): string {
  if (path[0] === 'acts' && path.length > 1) return path[1];
  if (path[0] === 'cursor' && path.length > 1) return `cursor.${path[1]}`;
  return path[0] ?? '';
}

// Each string of the file with its path, and whether it names a key.
function* strings(value: Json, path: string[] = []): Generator<{ path: string[]; text: string; key: boolean }> {
  if (typeof value === 'string') {
    const field = path.at(-1);
    const key = field === 'key' || (path.at(-2) === 'also' && /^\d+$/.test(field ?? ''));
    yield { path, text: value, key };
  } else if (Array.isArray(value)) {
    for (const [i, item] of value.entries()) yield* strings(item, [...path, String(i)]);
  } else if (value && typeof value === 'object') {
    for (const [field, item] of Object.entries(value)) yield* strings(item, [...path, field]);
  }
}

/** Each failure of a parsed acts.json; none where it holds. */
export function validateActs(acts: Json): string[] {
  const failures: string[] = [];

  for (const { path, text, key } of strings(acts)) {
    const where = path.join('.');
    if (key && !isKeyName(text)) {
      failures.push(`${entry(path)}: "${text}" is not the browser's name for a key (${where})`);
    }
    for (const [placeholder] of text.matchAll(/\{[^{}]*\}/g)) {
      if (!placeholders.has(placeholder)) {
        failures.push(
          `${entry(path)}: ${placeholder} is no placeholder a page fills; the words hold {n}, {key} and {time} alone (${where})`,
        );
      }
    }
  }

  // The keys a review takes outside a text field: each move of the
  // cursor's, and each act's key and also.
  const takers = new Map<string, { entry: string; where: string }[]>();
  for (const group of ['cursor', 'acts']) {
    const entries = acts && typeof acts === 'object' && !Array.isArray(acts) ? acts[group] : undefined;
    if (!entries || typeof entries !== 'object' || Array.isArray(entries)) continue;
    for (const [name, value] of Object.entries(entries)) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
      const keys: [string, Json][] = [['key', value.key]];
      if (Array.isArray(value.also)) keys.push(...value.also.map((k, i): [string, Json] => [`also.${i}`, k]));
      for (const [field, key] of keys) {
        if (typeof key !== 'string') continue;
        const path = [group, name];
        takers.set(key, [...(takers.get(key) ?? []), { entry: entry(path), where: `${path.join('.')}.${field}` }]);
      }
    }
  }
  for (const [key, by] of takers) {
    if (by.length < 2) continue;
    const names = by.map((b) => b.entry);
    const list = names.length === 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
    failures.push(`${list} each take "${key}" outside a text field (${by.map((b) => b.where).join(', ')})`);
  }

  return failures;
}

// The stylesheet lint: a stylesheet of the acts writes no colour, length
// or face of its own, and reads no token that tokens.css does not define
// (style-comes-from-one-set-of-tokens). `lintStylesheet` answers each
// finding with its line.

// CSS's named colours.
const namedColours = new Set(
  (
    'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown ' +
    'burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan ' +
    'darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid ' +
    'darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet ' +
    'deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ' +
    'ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki ' +
    'lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow ' +
    'lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray ' +
    'lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine ' +
    'mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise ' +
    'mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab ' +
    'orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru ' +
    'pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown ' +
    'seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan ' +
    'teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'
  ).split(' '),
);

// CSS's lengths: a number with one of these units.
const length =
  /(?<![\w.#-])(\d*\.?\d+)(px|rem|em|ex|ch|cap|ic|lh|rlh|vw|vh|vi|vb|vmin|vmax|svw|svh|lvw|lvh|dvw|dvh|cqw|cqh|cqi|cqb|cqmin|cqmax|cm|mm|q|in|pt|pc)(?![\w-])/gi;

// The generic families, and the faces a font shorthand may name.
const genericFaces =
  /(?<![\w-])(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|math|emoji|fangsong)(?![\w-])/i;

// The text with each comment and each string's content blanked, so each
// finding keeps its line and its place.
const blank = (text: string) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, (all) => all.replace(/[^\n]/g, ' '))
    .replace(/(["'])(?:\\.|(?!\1)[^\\\n])*\1/g, (all) => all[0] + ' '.repeat(all.length - 2) + all[0]);

/** The --ap- tokens a stylesheet defines. */
export const definedTokens = (tokens: string) =>
  new Set([...blank(tokens).matchAll(/(--ap-[\w-]+)\s*:/g)].map(([, name]) => name));

/** Each colour, length or face a stylesheet writes of its own, and each token tokens.css lacks, by line. */
export function lintStylesheet(css: string, tokens: string): string[] {
  const defined = definedTokens(tokens);
  const text = blank(css);
  const lineOf = (index: number) => text.slice(0, index).split('\n').length;
  const findings: { at: number; message: string }[] = [];
  const found = (at: number, message: string) => findings.push({ at, message });

  // Each length in the text from `start`, but 0.
  const lengths = (part: string, start: number, what: string) => {
    for (const match of part.matchAll(length)) {
      if (Number(match[1]) !== 0)
        found(start + match.index!, `${what} writes ${match[0]}, a length of its own; take it from a --ap- token`);
    }
  };

  // The lengths of an at-rule's prelude, such as a media query's width.
  for (const match of text.matchAll(/@(media|container|supports)\b([^{;]*)/g)) {
    lengths(match[2], match.index! + match[0].length - match[2].length, `@${match[1]}`);
  }

  // Each declaration, a name and its value up to ; or }; a selector, whose
  // part before { only looks like one, is not.
  for (const match of text.matchAll(/(--[\w-]+|[a-zA-Z-]+)\s*:([^;{}]*)(?=[;}]|$)/g)) {
    const [, property, value] = match;
    const start = match.index! + match[0].length - value.length;
    const shown = `${property}: ${css.slice(start, start + value.length).trim()}`;

    if (property.startsWith('--ap-') && !defined.has(property)) {
      found(match.index!, `${property} is a token that tokens.css does not define`);
    }
    for (const token of value.matchAll(/--ap-[\w-]+/g)) {
      if (!defined.has(token[0]))
        found(start + token.index!, `${shown} names ${token[0]}, which tokens.css does not define`);
    }

    for (const hex of value.matchAll(/#[0-9a-f]{3,8}(?![\w-])/gi))
      found(start + hex.index!, `${shown} is a colour of its own; take it from a --ap- token`);
    for (const fn of value.matchAll(/(?<![\w-])(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi)) {
      found(start + fn.index!, `${shown} is a colour of its own; take it from a --ap- token`);
    }
    const words = value.replace(/var\(\s*--[\w-]+/g, (all) => ' '.repeat(all.length));
    for (const word of words.matchAll(/(?<![\w-])[a-z]+(?![\w-])/gi)) {
      if (namedColours.has(word[0].toLowerCase()))
        found(start + word.index!, `${shown} is a colour of its own; take it from a --ap- token`);
    }

    lengths(value, start, shown);

    if (property === 'font-family' && !/^\s*var\(--ap-font-[\w-]+\)\s*$/.test(value)) {
      found(start, `${shown} names a face of its own; take it from var(--ap-font-…)`);
    }
    if (property === 'font') {
      const original = css.slice(start, start + value.length).replace(/var\(--ap-font-[\w-]+\)/g, '');
      if (/["']/.test(original) || genericFaces.test(original))
        found(start, `${shown} names a face of its own; take it from var(--ap-font-…)`);
    }
  }

  return findings.sort((a, b) => a.at - b.at).map(({ at, message }) => `line ${lineOf(at)}: ${message}`);
}
