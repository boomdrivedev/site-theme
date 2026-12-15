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
    all.map((e) => (e.hasAttribute('data-ap-paragraph') ? `¶${e.getAttribute('data-ap-paragraph')}` : e.getAttribute('data-ap-item'))),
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
    const inside = await page.$eval('[aria-current="true"]', (e) => e.closest('[data-ap-item]')?.getAttribute('data-ap-item'));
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
