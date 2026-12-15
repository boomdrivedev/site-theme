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
        failures.push(`${entry(path)}: ${placeholder} is no placeholder a page fills; the words hold {n}, {key} and {time} alone (${where})`);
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
