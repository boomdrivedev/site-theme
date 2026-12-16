// review.js on the reference review, served as a tool serves it: the
// cursor, the notes, the answers and the key sheet, each by its keys
// (specs/review-keys).

import { describe, expect, setDefaultTimeout, test } from 'bun:test';
import type { Page } from 'playwright';
import { session } from './serve';

setDefaultTimeout(30_000);
const browser = session();

// Each paragraph or item the cursor marks, as ¶<n> or the item's id.
const marked = (page: Page) =>
  page.$$eval('[aria-current="true"]', (all) =>
    all.map((e) =>
      e.hasAttribute('data-ap-paragraph') ? `¶${e.getAttribute('data-ap-paragraph')}` : e.getAttribute('data-ap-item'),
    ),
  );

// Whether the element the selector finds is wholly in the view.
const inView = (page: Page, selector: string) =>
  page.$eval(selector, (e) => {
    const box = e.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= innerHeight;
  });

describe('review keys: paragraphs', () => {
  test('walking down and back', async () => {
    const page = await browser.open('/review.html', { width: 480, height: 220 });
    expect(await marked(page)).toEqual(['¶1']);
    expect(await inView(page, '[data-ap-paragraph="3"]')).toBe(false);
    const seen = [];
    for (const key of ['ArrowDown', 'j', 'k']) {
      await page.keyboard.press(key);
      seen.push(await marked(page));
      if (seen.length === 2) expect(await inView(page, '[data-ap-paragraph="3"]')).toBe(true);
    }
    expect(seen).toEqual([['¶2'], ['¶3'], ['¶2']]);
  });

  test('at the last paragraph', async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    expect(await marked(page)).toEqual(['¶3']);
    await page.keyboard.press('ArrowDown');
    expect(await marked(page)).toEqual(['¶3']);
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    expect(await marked(page)).toEqual(['¶1']);
  });
});

describe('review keys: items', () => {
  test('into an item and out', async () => {
    const page = await browser.open('/review.html?list');
    expect(await marked(page)).toEqual(['tokens']);
    const seen = [];
    for (const key of ['ArrowDown', 'l', 'j', 'h']) {
      await page.keyboard.press(key);
      seen.push(await marked(page));
    }
    expect(seen).toEqual([['keys'], ['¶1'], ['¶2'], ['keys']]);
    const inside = await page.$eval('[aria-current="true"]', (e) =>
      e.closest('[data-ap-item]')?.getAttribute('data-ap-item'),
    );
    expect(inside).toBe('keys');
  });

  test('right and left do nothing on a review with no list', async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('ArrowDown');
    for (const key of ['ArrowRight', 'l', 'ArrowLeft', 'h']) {
      await page.keyboard.press(key);
      expect(await marked(page)).toEqual(['¶2']);
    }
  });
});

// What the stand-in for the tool did, in order.
const toolLog = (page: Page) => page.evaluate(() => (window as unknown as { toolLog: string[] }).toolLog);

// The element the focus is on, as ¶<n>, the box of note <n>, or its tag.
const focused = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement!;
    if (e.hasAttribute('data-ap-paragraph')) return `¶${e.getAttribute('data-ap-paragraph')}`;
    const note = e.closest('[data-ap-note]');
    if (note && e.matches('textarea')) return `box ${note.getAttribute('data-ap-note')}`;
    return e.tagName.toLowerCase();
  });

const hasDraft = (page: Page, n: number) =>
  page.$eval(`[data-ap-paragraph="${n}"]`, (e) => e.hasAttribute('data-ap-draft'));

// Each draft the browser keeps in its local storage, by its key.
const storedDrafts = (page: Page) =>
  page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith('ap-draft:'))));

// Walks down `down` paragraphs from the marked one, types a note there and
// closes its box with Escape, keeping the words as a draft.
async function draft(page: Page, down: number, words: string) {
  for (let i = 0; i < down; i += 1) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.keyboard.type(words);
  await page.keyboard.press('Escape');
}

describe('review keys: notes', () => {
  test('opening a note', async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('n');
    const note = page.locator('form[data-ap-note="2"]');
    expect(await note.isVisible()).toBe(true);
    expect(await note.locator('label').textContent()).toBe('Your note on ¶2');
    expect(await focused(page)).toBe('box 2');
    expect(await note.locator('textarea').inputValue()).toBe('');
    expect(await page.locator('form[data-ap-note]:visible').count()).toBe(1);
  });

  test('saving a note', async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Say which key');
    await page.keyboard.press('Control+Enter');
    expect(await toolLog(page)).toEqual(['note ¶2: Say which key']);
    const note = page.locator('form[data-ap-note="2"]');
    expect(await note.isHidden()).toBe(true);
    expect(await marked(page)).toEqual(['¶2']);
    expect(await focused(page)).toBe('¶2');
    await page.waitForSelector('form[data-ap-note="2"][data-ap-state="saved"]', { state: 'attached' });
    expect(await hasDraft(page, 2)).toBe(false);
    await page.reload();
    expect(await hasDraft(page, 2)).toBe(false);
    expect(await note.locator('textarea').inputValue()).toBe('');
  });

  test('a draft through a reload', async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Too long');
    await page.keyboard.press('Escape');
    expect(await page.locator('form[data-ap-note="3"]').isHidden()).toBe(true);
    expect(await hasDraft(page, 3)).toBe(true);
    expect(await marked(page)).toEqual(['¶3']);
    expect(await focused(page)).toBe('¶3');
    await page.reload();
    expect(await hasDraft(page, 3)).toBe(true);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    expect(await focused(page)).toBe('box 3');
    expect(await page.locator('form[data-ap-note="3"] textarea').inputValue()).toBe('Too long');
    expect(await toolLog(page)).toEqual([]);
  });

  test('a draft through closing the tab', async () => {
    let page = await browser.open('/review.html');
    await draft(page, 2, 'Too long');
    expect(await storedDrafts(page)).toEqual({ 'ap-draft:/review.html::3': 'Too long' });
    page = await browser.reopen(page);
    expect(await hasDraft(page, 3)).toBe(true);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    expect(await focused(page)).toBe('box 3');
    expect(await page.locator('form[data-ap-note="3"] textarea').inputValue()).toBe('Too long');
    await page.keyboard.press('Control+Enter');
    expect(await toolLog(page)).toEqual(['note ¶3: Too long']);
    await page.waitForSelector('form[data-ap-note="3"][data-ap-state="saved"]', { state: 'attached' });
    expect(await hasDraft(page, 3)).toBe(false);
    expect(await storedDrafts(page)).toEqual({});
    page = await browser.reopen(page);
    expect(await hasDraft(page, 3)).toBe(false);
    expect(await page.locator('form[data-ap-note="3"] textarea').inputValue()).toBe('');
  });

  test("a letter typed in a note's box", async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('Enter');
    await page.keyboard.type('jky');
    expect(await page.locator('form[data-ap-note="1"] textarea').inputValue()).toBe('jky');
    expect(await marked(page)).toEqual(['¶1']);
    expect(await focused(page)).toBe('box 1');
    expect(await toolLog(page)).toEqual([]);
  });
});

describe('review keys: answers', () => {
  test('each answer by its key', async () => {
    const page = await browser.open('/review.html');
    for (const key of ['y', 'Escape', 'b', 'Escape', 'd']) await page.keyboard.press(key);
    expect(await toolLog(page)).toEqual(['accept', 'cancel', 'send-back', 'cancel', 'drop']);
  });

  test('Mod+Enter sends the notes', async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('ControlOrMeta+Enter');
    expect(await toolLog(page)).toEqual(['send']);
  });

  test('sending the notes drops each draft', async () => {
    let page = await browser.open('/review.html');
    await draft(page, 1, 'Say which key');
    await draft(page, 1, 'Too long');
    expect(Object.keys(await storedDrafts(page))).toHaveLength(2);
    await page.keyboard.press('ControlOrMeta+Enter');
    expect(await toolLog(page)).toEqual(['send']);
    await page.waitForSelector('[data-ap-act="send"][data-ap-state="sent"]', { state: 'attached' });
    expect([await hasDraft(page, 2), await hasDraft(page, 3)]).toEqual([false, false]);
    expect(await storedDrafts(page)).toEqual({});
    page = await browser.reopen(page);
    expect([await hasDraft(page, 2), await hasDraft(page, 3)]).toEqual([false, false]);
  });

  test('a send that fails keeps each draft', async () => {
    let page = await browser.open('/review.html?fails=not-sent');
    await draft(page, 2, 'Too long');
    await page.keyboard.press('ControlOrMeta+Enter');
    await page.waitForSelector('[data-ap-act="send"][data-ap-state="failed"]', { state: 'attached' });
    expect(await hasDraft(page, 3)).toBe(true);
    page = await browser.reopen(page);
    expect(await hasDraft(page, 3)).toBe(true);
  });

  test('a page with no answers', async () => {
    const page = await browser.open('/review.html?departs=answers');
    const before = await page.$eval('main', (e) => e.outerHTML);
    await page.keyboard.press('y');
    expect(await toolLog(page)).toEqual([]);
    expect(await page.$eval('main', (e) => e.outerHTML)).toBe(before);
  });

  test('cancelling a waiting accept', async () => {
    const page = await browser.open('/review.html');
    await page.keyboard.press('y');
    expect(await page.locator('[data-ap-wait]').isVisible()).toBe(true);
    await page.keyboard.press('Escape');
    expect(await toolLog(page)).toEqual(['accept', 'cancel']);
    expect(await page.locator('[data-ap-wait]').count()).toBe(0);
  });

  test('a key changed in acts.json', async () => {
    const changed = JSON.parse(await Bun.file(new URL('../../src/acts.json', import.meta.url)).text());
    changed.acts.accept.key = 'a';
    browser.serveActs(changed);
    const page = await browser.open('/review.html');
    await page.keyboard.press('y');
    expect(await toolLog(page)).toEqual([]);
    await page.keyboard.press('a');
    expect(await toolLog(page)).toEqual(['accept']);
  });
});

describe('review keys: sheet', () => {
  test('the key sheet', async () => {
    const acts = JSON.parse(await Bun.file(new URL('../../src/acts.json', import.meta.url)).text());
    const page = await browser.open('/review.html');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('?');
    const sheet = page.locator('dialog[data-ap-keys]');
    expect(await sheet.evaluate((e: HTMLDialogElement) => e.open)).toBe(true);
    const rows = await sheet.locator('dl > div').evaluateAll((all) =>
      all.map((row) => ({
        keys: [...row.querySelectorAll('dt kbd')].map((k) => k.getAttribute('data-ap-key')),
        label: row.querySelector('dd')?.textContent,
      })),
    );
    const entries = [...Object.values(acts.cursor), ...Object.values(acts.acts)] as {
      key: string;
      also?: string[];
      label: string;
    }[];
    for (const { key, also = [], label } of entries) expect(rows).toContainEqual({ keys: [key, ...also], label });
    await page.keyboard.press('Escape');
    expect(await sheet.evaluate((e: HTMLDialogElement) => e.open)).toBe(false);
    expect(await marked(page)).toEqual(['¶2']);
    await page.keyboard.press('j');
    expect(await marked(page)).toEqual(['¶3']);
  });
});

// Each control's tooltip, by its act, or as cancel or save.
const tooltips = (page: Page) =>
  page.$$eval('[data-ap-act], [data-ap-cancel], [data-ap-note] button', (all) =>
    Object.fromEntries(
      all.map((e) => [
        e.getAttribute('data-ap-act') ?? (e.hasAttribute('data-ap-cancel') ? 'cancel' : 'save'),
        e.getAttribute('title'),
      ]),
    ),
  );

// Whether the page marks ⌘ or Ctrl held.
const held = (page: Page) => page.evaluate(() => document.documentElement.hasAttribute('data-ap-mod'));

describe('review keys: where a key is found', () => {
  test("each control's tooltip", async () => {
    const page = await browser.open('/review.html');
    const mod = (await page.evaluate(() => /Mac|iPhone|iPad/.test(navigator.platform))) ? '⌘' : 'ctrl ';
    expect(await tooltips(page)).toMatchObject({
      send: `Send notes · ${mod}↵`,
      accept: 'Accept · y',
      'send-back': 'Send back · b',
      drop: 'Drop · d',
      save: `Save · ${mod}↵`,
    });
    await page.keyboard.press('y');
    await page.waitForSelector('[data-ap-wait] [data-ap-cancel]');
    expect((await tooltips(page)).cancel).toBe('Cancel · esc');
  });

  test('a tooltip the page writes itself', async () => {
    const page = await browser.open('/review.html?departs=tooltip');
    expect((await tooltips(page)).accept).toBe('Accept (y)');
  });

  test('⌘ or Ctrl held', async () => {
    const page = await browser.open('/review.html');
    expect(await held(page)).toBe(false);
    for (const key of ['Control', 'Meta']) {
      await page.keyboard.down(key);
      expect(await held(page)).toBe(true);
      await page.keyboard.up(key);
      expect(await held(page)).toBe(false);
    }
    await page.keyboard.press('Enter');
    await page.keyboard.type('Say');
    await page.keyboard.down('Control');
    expect(await held(page)).toBe(true);
    await page.keyboard.up('Control');
    expect(await held(page)).toBe(false);
    expect(await page.locator('form[data-ap-note="1"] textarea').inputValue()).toBe('Say');
    await page.keyboard.down('Control');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    expect(await held(page)).toBe(false);
    await page.keyboard.up('Control');
    expect(await toolLog(page)).toEqual([]);
  });
});
