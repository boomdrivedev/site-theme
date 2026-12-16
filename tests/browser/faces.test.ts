// The family's faces on a site that takes the theme: the demo's plain page
// for boomdrive, built from base.css, the bar and the diagram, loads each
// face that fonts.css imports (specs/act-look, "A family site keeps its
// faces"). It reads demo/dist, so `bun run check` runs it after
// `bun run demo:build`.

import { describe, expect, setDefaultTimeout, test } from 'bun:test';
import { session } from './serve';

setDefaultTimeout(30_000);
const browser = session();

describe('faces', () => {
  test("the demo's plain page for boomdrive loads Space Grotesk, IBM Plex Sans and IBM Plex Mono", async () => {
    const page = await browser.open('/site-theme/plain/boomdrive/');
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts]
        .filter((face) => face.status === 'loaded')
        .map((face) => face.family.replace(/^["']|["']$/g, ''));
    });
    expect([...new Set(loaded)].sort()).toEqual(['IBM Plex Mono', 'IBM Plex Sans', 'Space Grotesk']);
  });
});
