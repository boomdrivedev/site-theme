// How the bar and the footer show each member: its name linked to its site,
// or with no link where it has none, and no design book
// (specs/family-list). It reads demo/dist, so package:test runs it after
// package:build.

import { describe, expect, setDefaultTimeout, test } from 'bun:test';
import { family } from '../../src/family';
import { session } from './serve';

setDefaultTimeout(30_000);
const browser = session();

// The demo's Starlight site, and a plain page.
describe.each(['/site-theme/page/', '/site-theme/plain/rollway/'])('family on %s', (path) => {
  test('the bar links each member with a site, and names each with none', async () => {
    const page = await browser.open(path);
    const shown = await page.locator('.ap-bar li').evaluateAll((items) =>
      items.map((item) => ({
        name: item.textContent?.trim(),
        links: [...item.querySelectorAll('a')].map((a) => a.getAttribute('href')),
      })),
    );
    expect(shown.map(({ links }) => links)).toEqual(family.map((m) => (m.site ? [m.site] : [])));
    for (const [i, m] of family.entries()) expect(shown[i]!.name).toStartWith(m.name);
  });

  test('the footer links each member with a site by its name and "Site", and no design book', async () => {
    const page = await browser.open(path);
    const shown = await page.locator('.ap-footer li').evaluateAll((items) =>
      items.map((item) => ({
        name: item.querySelector('.name')?.textContent?.trim(),
        links: [...item.querySelectorAll('a')].map((a) => [a.textContent?.trim(), a.getAttribute('href')]),
      })),
    );
    expect(shown).toEqual(
      family.map((m) => ({
        name: m.name,
        links: m.site
          ? [
              [m.name, m.site],
              ['Site', m.site],
            ]
          : [],
      })),
    );
  });
});
