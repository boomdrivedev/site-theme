// The packages' cases: each export of package.json resolves by the
// package's own name to its file under src/, as a site's import resolves
// it; the manifest names no version; the npm package holds each exported
// file and none of the crate's source; and the gate runs the crate's
// check (specs/theme-packages).

import { describe, expect, test } from 'bun:test';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';

const repository = join(import.meta.dir, '..');
const fields = JSON.parse(readFileSync(join(repository, 'package.json'), 'utf8')) as Record<string, unknown>;
const manifest = fields as {
  name: string;
  exports: Record<string, string>;
  scripts: Record<string, string>;
};

// The files bun packs from a copy of the tree, whose manifest is given a
// version as timber's npm projection gives one before it packs: bun packs
// no manifest that names none, and the tree's names none
// (no-file-of-a-tree-carries-a-version). The copy holds each file that
// git tracks or would track, as the tree holds it.
function packed(): string[] {
  const copy = mkdtempSync(join(tmpdir(), 'site-theme-pack-'));
  try {
    const listed = Bun.spawnSync(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
      cwd: repository,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    expect(listed.exitCode, listed.stderr.toString()).toBe(0);
    for (const file of listed.stdout.toString().split('\0')) {
      if (!file || !existsSync(join(repository, file))) continue;
      mkdirSync(dirname(join(copy, file)), { recursive: true });
      copyFileSync(join(repository, file), join(copy, file));
    }
    writeFileSync(join(copy, 'package.json'), JSON.stringify({ ...fields, version: '1.2.3' }, null, 2));
    const pack = Bun.spawnSync(['bun', 'pm', 'pack', '--dry-run'], { cwd: copy, stdout: 'pipe', stderr: 'pipe' });
    expect(pack.exitCode, pack.stderr.toString()).toBe(0);
    return [...pack.stdout.toString().matchAll(/^packed\s+\S+\s+(.+)$/gm)].map(([, file]) => file.trim());
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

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

  test('package.json names no version', () => {
    expect(Object.keys(fields)).not.toContain('version');
  });

  test("the npm package's files", () => {
    const files = packed();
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
