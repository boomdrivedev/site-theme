// The acts' cases: acts.json holds each act of a review with its words and
// keys as specs/act-words-and-keys gives them, and the acts check
// (scripts/acts.ts) answers each copy that departs; a stylesheet of the
// acts reads the tokens alone (specs/act-look).

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { definedTokens, lintStylesheet, validateActs } from './acts';

const src = join(import.meta.dir, '..', 'src');
const read = (name: string) => readFileSync(join(src, name), 'utf8');
const acts = JSON.parse(read('acts.json'));

const answers = ['accept', 'send-back', 'drop'] as const;
const signatureFails = {
  timeout: ['The signature timed out.', 'Try again, then touch your key when it blinks.'],
  'no-key': ["The page couldn't reach {key}.", "Check that it's plugged in, then try again."],
};

describe('acts.json', () => {
  test('each act of a review has its entry', () => {
    expect(Object.keys(acts.acts)).toEqual(['note', 'send', 'accept', 'send-back', 'drop']);
    for (const [name, act] of Object.entries<{ label: string; key: string; signs: boolean }>(acts.acts)) {
      expect(act.label, name).toBeString();
      expect(act.label.length, name).toBeGreaterThan(0);
      expect(act.key, name).toBeString();
      expect(act.key.length, name).toBeGreaterThan(0);
      expect(act.signs, name).toBe((answers as readonly string[]).includes(name));
    }
  });

  test("the note's entry", () => {
    expect(acts.acts.note).toEqual({
      label: 'Note',
      key: 'Enter',
      also: ['n'],
      signs: false,
      fields: [{ name: 'words', label: 'Your note on ¶{n}' }],
      save: { key: 'Mod+Enter', label: 'Save' },
      close: { key: 'Escape', words: 'Your words stay here as a draft.' },
      fails: { 'not-saved': ["Your note wasn't saved.", 'Your words are still here. Save it again.'] },
    });
  });

  test("the send's entry", () => {
    expect(acts.acts.send).toEqual({
      label: 'Send notes',
      key: 'Mod+Enter',
      signs: false,
      fails: { 'not-sent': ["Your notes weren't sent.", "They're still here. Send them again."] },
    });
  });

  test('what each answer asks while the key waits', () => {
    expect(answers.map((name) => [name, acts.acts[name].label, acts.acts[name].key, acts.acts[name].waits])).toEqual([
      [
        'accept',
        'Accept',
        'y',
        { 'security-key': 'Touch your security key to accept.', passkey: 'Use your passkey to accept.' },
      ],
      [
        'send-back',
        'Send back',
        'b',
        { 'security-key': 'Touch your security key to send it back.', passkey: 'Use your passkey to send it back.' },
      ],
      [
        'drop',
        'Drop',
        'd',
        { 'security-key': 'Touch your security key to drop it.', passkey: 'Use your passkey to drop it.' },
      ],
    ]);
  });

  test('the reasons are optional', () => {
    expect(acts.acts['send-back'].fields).toEqual([{ name: 'reason', label: 'Why you send it back', optional: true }]);
    expect(acts.acts.drop.fields).toEqual([{ name: 'reason', label: 'Why you drop it', optional: true }]);
    expect(acts.acts.accept.fields).toBeUndefined();
  });

  test('every answer fails in the same words', () => {
    for (const name of answers) expect(acts.acts[name].fails, name).toEqual(signatureFails);
  });

  test("the wait's entry", () => {
    expect(acts.wait).toEqual({
      left: '{time} left',
      cancel: { label: 'Cancel', key: 'Escape' },
      untouched: 'This key signs with no touch.',
    });
  });

  test("the cursor's entry", () => {
    expect(
      Object.fromEntries(
        Object.entries<{ key: string; also?: string[] }>(acts.cursor).map(([move, { key, also }]) => [
          move,
          [key, ...(also ?? [])],
        ]),
      ),
    ).toEqual({
      previous: ['ArrowUp', 'k'],
      next: ['ArrowDown', 'j'],
      into: ['ArrowRight', 'l'],
      out: ['ArrowLeft', 'h'],
      keys: ['?'],
    });
    for (const [move, { label }] of Object.entries<{ label: string }>(acts.cursor)) {
      expect(label, move).toBeString();
      expect(label.length, move).toBeGreaterThan(0);
    }
  });
});

// A copy of acts.json as the package holds it, changed by `change`.
function copy(change: (acts: any) => void) {
  const acts = structuredClone(JSON.parse(read('acts.json')));
  change(acts);
  return acts;
}

describe('acts.json validates', () => {
  // Each copy that departs, with what the check answers compared as a
  // snapshot (wrong-input-is-one-table-of-cases-for-each-input).
  const cases: [string, (acts: any) => void][] = [
    ['a key with another name, Return', (acts) => (acts.acts.accept.key = 'Return')],
    ['two entries on one key, a drop on y', (acts) => (acts.acts.drop.key = 'y')],
    ['an unknown placeholder, {paragraph}', (acts) => (acts.acts.note.fields[0].label = 'Your note on {paragraph}')],
  ];

  test.each(cases)('%s', (_, change) => {
    expect(validateActs(copy(change))).toMatchSnapshot();
  });

  test('the file as written', () => {
    expect(validateActs(acts)).toEqual([]);
  });
});

describe('stylesheet lint', () => {
  const tokens = read('tokens.css');

  // Each stylesheet that departs, with what the lint answers compared as a
  // snapshot.
  const cases: [string, string][] = [
    ['a literal colour', '[data-ap-wait] {\n  color: #fff;\n}\n'],
    ['a length but 0', '[data-ap-note] {\n  margin: 0;\n  padding: 12px;\n}\n'],
    ['a token tokens.css does not define', '[data-ap-answers] {\n  display: flex;\n  gap: var(--ap-nope);\n}\n'],
  ];

  test.each(cases)('%s', (_, css) => {
    expect(lintStylesheet(css, tokens)).toMatchSnapshot();
  });

  test('a stylesheet of tokens alone', () => {
    const css =
      '/* 12px, #fff */\n[data-ap-note]:not([hidden]) {\n  padding: var(--ap-space-3) 0;\n  color: var(--ap-fg);\n  font-family: var(--ap-font-mono);\n  border: var(--ap-hairline) solid transparent;\n}\n';
    expect(lintStylesheet(css, tokens)).toEqual([]);
  });
});

describe('acts.css as written', () => {
  const css = read('acts.css');
  const tokens = read('tokens.css');

  test('the stylesheet as written', () => {
    expect(lintStylesheet(css, tokens)).toEqual([]);
    const statements = css.replace(/\/\*[\s\S]*?\*\//g, '').trim();
    expect(statements.startsWith("@import './tokens.css';")).toBe(true);
  });

  test('no import in the tokens', () => {
    expect(tokens).not.toMatch(/@import/);
    const scale = [
      '--ap-space-1',
      '--ap-space-2',
      '--ap-space-3',
      '--ap-space-4',
      '--ap-space-5',
      '--ap-space-6',
      '--ap-text-xs',
      '--ap-text-sm',
      '--ap-hairline',
    ];
    const defined = definedTokens(tokens);
    for (const token of scale) expect(defined.has(token), token).toBe(true);
    const read = new Set(css.match(/--ap-(space|text)-[\w-]+|--ap-hairline/g));
    expect([...read].some((t) => t.startsWith('--ap-space-'))).toBe(true);
    expect([...read].some((t) => t.startsWith('--ap-text-'))).toBe(true);
    for (const token of read) expect(defined.has(token), token).toBe(true);
  });
});
