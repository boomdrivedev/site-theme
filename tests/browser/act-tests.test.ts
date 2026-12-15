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
    for (const part of ['note', 'opening the note', 'Your note on ¶2', 'Comment on ¶2']) expect(message).toContain(part);
    expect(message).toMatchInlineSnapshot(`"note: opening the note with Enter: its label reads "Comment on ¶2", where acts.json gives "Your note on ¶2""`);
  });
});
