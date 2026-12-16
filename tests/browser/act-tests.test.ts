// act-tests.js against the reference review, as a page's own suite runs
// it: each act's test resolves where the page keeps the act's design, and
// throws, naming what departs, where it does not (specs/act-browser-tests).

import { describe, expect, setDefaultTimeout, test } from 'bun:test';
import acts from '../../src/acts.json';
import * as actTests from '../../src/act-tests.js';
import { session } from './serve';

setDefaultTimeout(30_000);
const browser = session();

// The error a test throws, or none.
async function thrown(run: Promise<unknown>): Promise<string | undefined> {
  try {
    await run;
    return undefined;
  } catch (error) {
    return (error as Error).message;
  }
}

describe('act tests: note', () => {
  test('the note on the reference review', async () => {
    const page = await browser.open('/review.html');
    await actTests.note(page, { acts });
    expect(await page.evaluate(() => (window as unknown as { toolLog: string[] }).toolLog)).toEqual([
      'note ¶2: A note kept as a draft, then saved',
    ]);
  });

  test('the note on the reference list', async () => {
    const page = await browser.open('/review.html?list');
    await actTests.note(page, { acts });
  });

  test('a label that departs', async () => {
    const page = await browser.open('/review.html?departs=label');
    const message = await thrown(actTests.note(page, { acts }));
    expect(message).toBeString();
    for (const part of ['note', 'opening the note', 'Your note on ¶2', 'Comment on ¶2'])
      expect(message).toContain(part);
    expect(message).toMatchInlineSnapshot(
      `"note: opening the note with Enter: its label reads "Comment on ¶2", where acts.json gives "Your note on ¶2""`,
    );
  });
});

describe('act tests: answers', () => {
  const yubikey = { kind: 'security-key', name: 'YubiKey 5C on your keyring · security key' } as const;
  const passkey = { kind: 'passkey', name: 'iCloud Keychain · passkey' } as const;
  const query = (key: { kind: string; name: string }) => `key=${key.kind}&name=${encodeURIComponent(key.name)}`;

  test('a cancelled accept', async () => {
    const page = await browser.open(`/review.html?${query(yubikey)}`);
    await actTests.accept(page, { acts, key: yubikey, end: 'cancel' });
    expect(await page.evaluate(() => (window as unknown as { toolLog: string[] }).toolLog)).toEqual([
      'accept',
      'cancel',
    ]);
  });

  test('a send back that times out', async () => {
    const page = await browser.open(
      `/review.html?${query(passkey)}&fails=timeout&program=${encodeURIComponent('operation timed out')}`,
    );
    await actTests.sendBack(page, { acts, key: passkey, end: { fails: 'timeout', program: 'operation timed out' } });
  });

  test('a drop with a key that signs with no touch, and no key to reach', async () => {
    const page = await browser.open(
      `/review.html?${query(yubikey)}&touch=no&fails=no-key&program=${encodeURIComponent('no authenticator found')}`,
    );
    await actTests.drop(page, {
      acts,
      key: { ...yubikey, touch: false },
      end: { fails: 'no-key', program: 'no authenticator found' },
    });
  });

  test('a wait with a line missing', async () => {
    const page = await browser.open(`/review.html?${query(yubikey)}&departs=key-name`);
    const message = await thrown(actTests.accept(page, { acts, key: yubikey, end: 'cancel' }));
    expect(message).toBeString();
    for (const part of ['accept', 'the wait', '"key"', yubikey.name]) expect(message).toContain(part);
    expect(message).toMatchInlineSnapshot(
      `"accept: the wait: it shows no line "key", the key's name "YubiKey 5C on your keyring · security key""`,
    );
  });
});

describe('act tests: where a key is found', () => {
  const yubikey = { kind: 'security-key', name: 'YubiKey 5C on your keyring · security key' } as const;

  test('a tooltip that departs', async () => {
    const page = await browser.open('/review.html?departs=tooltip');
    const message = await thrown(actTests.accept(page, { acts, key: yubikey, end: 'cancel' }));
    expect(message).toBeString();
    for (const part of ['accept', 'the key of its control', 'Accept (y)', 'Accept · y'])
      expect(message).toContain(part);
    expect(message).toMatchInlineSnapshot(
      `"accept: the key of its control: its tooltip reads "Accept (y)", where it should read "Accept · y""`,
    );
  });

  test('a key that shows at rest', async () => {
    const page = await browser.open('/review.html?departs=key-at-rest');
    const message = await thrown(actTests.drop(page, { acts, key: yubikey, end: 'cancel' }));
    expect(message).toBeString();
    for (const part of ['drop', 'the key of its control', '"d"', 'at rest']) expect(message).toContain(part);
    expect(message).toMatchInlineSnapshot(
      `"drop: the key of its control: its key "d" shows at rest, with no ⌘ or Ctrl held"`,
    );
  });

  test('a key that never shows', async () => {
    const page = await browser.open('/review.html?departs=key-never');
    const message = await thrown(actTests.sendBack(page, { acts, key: yubikey, end: 'cancel', timeout: 500 }));
    expect(message).toBeString();
    for (const part of ['send-back', 'the key of its control', '"b"', 'held']) expect(message).toContain(part);
    expect(message).toMatchInlineSnapshot(
      `"send-back: the key of its control: its key "b" does not show while ⌘ or Ctrl is held"`,
    );
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-ap-mod'))).toBe(false);
  });
});

describe('act tests: send and cursor', () => {
  test('the send and the cursor on the reference review', async () => {
    const page = await browser.open('/review.html');
    await actTests.send(page, { acts });
    expect(await page.evaluate(() => (window as unknown as { toolLog: string[] }).toolLog)).toEqual(['send']);
    await actTests.cursor(page, { acts });
    const list = await browser.open('/review.html?list');
    await actTests.cursor(list, { acts });
  });

  test('the tests the file gives', async () => {
    expect(Object.keys(actTests.tests).sort()).toEqual(['accept', 'cursor', 'drop', 'note', 'send', 'send-back']);
    for (const run of Object.values(actTests.tests)) expect(run).toBeFunction();
    const text = await Bun.file(new URL('../../src/act-tests.js', import.meta.url)).text();
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(code).not.toMatch(/\bimport\b/);
    expect(code).not.toMatch(/\brequire\s*\(/);
  });
});
