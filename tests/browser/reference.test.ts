// The reference review that the browser check opens: its paragraphs, each
// with its note labelled from acts.json, and the reference list.

import { describe, expect, setDefaultTimeout, test } from 'bun:test';
import acts from '../../src/acts.json';
import { session } from './serve';

setDefaultTimeout(30_000);
const browser = session();
const label = (n: number) => acts.acts.note.fields[0].label.replace('{n}', String(n));
const names = (all: Element[], attribute: string) => all.map((e) => e.getAttribute(attribute));

describe('reference review', () => {
  test('draws three paragraphs, each with its closed note labelled from acts.json', async () => {
    const page = await browser.open('/review.html');
    expect(await page.locator('[data-ap-review] [data-ap-paragraph]').count()).toBe(3);
    for (const n of [1, 2, 3]) {
      const note = page.locator(`form[data-ap-note="${n}"]`);
      expect(await note.locator('label').textContent()).toBe(label(n));
      expect(await note.isHidden()).toBe(true);
      expect(await note.locator('textarea[name="words"]').count()).toBe(1);
    }
    expect(await page.locator('[data-ap-answers] [data-ap-act]').evaluateAll(names, 'data-ap-act')).toEqual([
      'send',
      'accept',
      'send-back',
      'drop',
    ]);
  });

  test('draws the reference list of two items under ?list', async () => {
    const page = await browser.open('/review.html?list');
    expect(await page.locator('[data-ap-list] [data-ap-item]').evaluateAll(names, 'data-ap-item')).toEqual([
      'tokens',
      'keys',
    ]);
    expect(await page.locator('[data-ap-item="keys"] [data-ap-paragraph]').count()).toBe(3);
  });
});
