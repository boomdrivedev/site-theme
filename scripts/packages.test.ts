// The packages' cases: each export of package.json resolves by the
// package's own name to its file under src/, as a site's import resolves
// it; the npm package holds each exported file and none of the crate's
// source; and the gate runs the crate's check (specs/theme-packages).

import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const repository = join(import.meta.dir, '..');
const manifest = JSON.parse(readFileSync(join(repository, 'package.json'), 'utf8')) as {
  name: string;
  exports: Record<string, string>;
  scripts: Record<string, string>;
};

// Each export the package gives, with its file under src/: those it gave
// before the acts, then the acts' own.
const exports: Record<string, string> = {
  '.': 'src/index.ts',
  './family': 'src/family.ts',
  './tokens.css': 'src/tokens.css',
  './base.css': 'src/base.css',
  './starlight.css': 'src/starlight.css',
  './FamilyBar.astro': 'src/FamilyBar.astro',
  './FamilyFooter.astro': 'src/FamilyFooter.astro',
  './Family.astro': 'src/Family.astro',
  './starlight/Header.astro': 'src/starlight/Header.astro',
  './starlight/Footer.astro': 'src/starlight/Footer.astro',
  './starlight/Banner.astro': 'src/starlight/Banner.astro',
  './fonts.css': 'src/fonts.css',
  './acts.json': 'src/acts.json',
  './review.js': 'src/review.js',
  './acts.css': 'src/acts.css',
  './act-tests.js': 'src/act-tests.js',
};

// The specifier a site writes for an export, such as
// `@agentplot/site-theme/fonts.css`.
const specifier = (path: string) => (path === '.' ? manifest.name : `${manifest.name}/${path.slice(2)}`);

describe('packages', () => {
  test('package.json exports each file, and no other', () => {
    expect(Object.keys(manifest.exports).sort()).toEqual(Object.keys(exports).sort());
  });

  test.each(Object.entries(exports))("%s resolves by the package's name to its file under src/", (path, file) => {
    const resolved = Bun.resolveSync(specifier(path), import.meta.dir);
    expect(relative(repository, resolved)).toBe(file);
    expect(existsSync(resolved)).toBe(true);
  });

  test("the npm package's files", () => {
    const pack = Bun.spawnSync(['bun', 'pm', 'pack', '--dry-run'], { cwd: repository, stdout: 'pipe', stderr: 'pipe' });
    expect(pack.exitCode).toBe(0);
    const files = [...pack.stdout.toString().matchAll(/^packed\s+\S+\s+(.+)$/gm)].map(([, file]) => file.trim());
    for (const file of Object.values(exports)) expect(files).toContain(file);
    expect(files.filter((file) => file.endsWith('.rs'))).toEqual([]);
  });

  test("the gate runs the crate's check", () => {
    expect(manifest.scripts.crate).toBe('cargo test --locked && cargo package --locked --allow-dirty');
    expect(manifest.scripts.check.split('&&').map((step) => step.trim())).toEqual(
      ['licenses', 'specs', 'changes', 'test', 'crate', 'demo:build', 'browser'].map((script) => `bun run ${script}`),
    );
  });
});
