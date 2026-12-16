// The browser check's server and browser. It serves the theme's files as a
// tool serves them from the crate, each as its bytes side by side under
// /theme/, beside the pages of tests/browser/ at the root, and the built
// demo under /site-theme/ as demo/scripts/shots.ts serves it. A test may
// hand it an acts.json to serve in place of the tree's.

import { afterAll, afterEach, beforeAll } from 'bun:test';
import { chromium, type Browser, type Page } from 'playwright';
import { join, normalize, resolve } from 'node:path';

const repository = resolve(import.meta.dir, '../..');
const roots = {
  theme: join(repository, 'src'),
  pages: import.meta.dir,
  demo: join(repository, 'demo/dist'),
};

// The type of each file a page loads, by its extension.
const types: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.js': 'text/javascript; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
};
const typeOf = (path: string) => types[path.slice(path.lastIndexOf('.'))];

// The file under `root` that `path` names, or none where it leaves the root.
function under(root: string, path: string): string | undefined {
  const file = normalize(join(root, decodeURIComponent(path)));
  return file.startsWith(root + '/') ? file : undefined;
}

async function respond(file: string | undefined): Promise<Response> {
  if (!file) return new Response('not found', { status: 404 });
  const bytes = Bun.file(file);
  if (!(await bytes.exists())) return new Response('not found', { status: 404 });
  const type = typeOf(file);
  return new Response(bytes, type ? { headers: { 'content-type': type } } : undefined);
}

export interface Served {
  /** The server's origin, as `http://localhost:<port>`. */
  origin: string;
  stop(): void;
}

/** Serves the reference pages, the theme's files and the built demo. */
export function serve(options: { acts?: unknown } = {}): Served {
  const server = Bun.serve({
    port: 0,
    async fetch(request) {
      const path = new URL(request.url).pathname;
      if (path === '/theme/acts.json' && options.acts !== undefined) {
        return new Response(JSON.stringify(options.acts), { headers: { 'content-type': types['.json'] } });
      }
      if (path.startsWith('/theme/')) return respond(under(roots.theme, path.slice('/theme/'.length)));
      if (path.startsWith('/site-theme/')) {
        let rest = path.slice('/site-theme/'.length);
        if (rest === '' || rest.endsWith('/')) rest += 'index.html';
        return respond(under(roots.demo, rest));
      }
      return respond(under(roots.pages, path.slice(1)));
    },
  });
  return { origin: `http://localhost:${server.port}`, stop: () => server.stop(true) };
}

/** The Chromium of devenv.nix, which holds the full browser and no headless shell. */
export function launch(): Promise<Browser> {
  return chromium.launch({ channel: 'chromium' });
}

/**
 * The browser and the server for one test file, started before its first
 * test and stopped after its last, with `open` for a fresh page at a path,
 * each closed after its test, `reopen` for the same page in a new tab, and
 * `serveActs` for an acts.json of the test's own.
 */
export function session() {
  let browser: Browser | undefined;
  let served: Served | undefined;
  const options: { acts?: unknown } = {};
  const pages: Page[] = [];
  beforeAll(async () => {
    browser = await launch();
    served = serve(options);
  });
  afterEach(async () => {
    for (const context of new Set(pages.splice(0).map((page) => page.context()))) await context.close();
    delete options.acts;
  });
  afterAll(async () => {
    await browser?.close();
    served?.stop();
  });
  return {
    get origin() {
      return served!.origin;
    },
    /** Serves `acts` as theme/acts.json, in place of the tree's, until the test ends. */
    serveActs(acts: unknown) {
      options.acts = acts;
    },
    /** A page in a context of its own, loaded at `path`. */
    async open(path: string, viewport = { width: 1024, height: 768 }): Promise<Page> {
      // A context of the test's own, not browser.newPage()'s, whose context
      // closes with its page.
      const context = await browser!.newContext({ viewport });
      const page = await context.newPage();
      pages.push(page);
      await page.goto(served!.origin + path);
      return page;
    },
    /**
     * Closes `page`, as a person closes its tab, and opens its address
     * again in a new tab of the same context, which keeps the context's
     * local storage and none of the closed tab's session storage.
     */
    async reopen(page: Page): Promise<Page> {
      const url = page.url();
      const context = page.context();
      await page.close();
      const again = await context.newPage();
      pages.push(again);
      await again.goto(url);
      return again;
    },
  };
}
