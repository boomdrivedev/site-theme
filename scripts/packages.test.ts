// The packages' cases: each export of package.json resolves by the
// package's own name to its file under src/, as a site's import resolves
// it; the manifest names no version; the npm package holds each exported
// file and none of the crate's source; and the gate runs the crate's
// static checks alone, while its test task packs it
// (specs/theme-packages).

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
const read = (path: string) => readFileSync(join(repository, path), 'utf8');

type Task = { command?: string; script?: string; tags?: string[] };
// The tasks a project's moon.yml declares, and the names of those that
// carry `tag`, in order.
const tasks = (path: string) => (Bun.YAML.parse(read(path)) as { tasks: Record<string, Task> }).tasks;
const tagged = (all: Record<string, Task>, tag: string) =>
  Object.entries(all)
    .filter(([, task]) => task.tags?.includes(tag))
    .map(([name]) => name)
    .sort();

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

  test("the gate runs the crate's static checks alone, and its test task packs it", () => {
    const policy = Bun.TOML.parse(read('.config/sluice.toml')) as {
      tests: { runner: string };
      branches: Record<string, { require: string[] }>;
    };
    expect(policy.tests.runner).toBe('moon');
    expect(Object.keys(policy.branches).sort()).toEqual(['bolt/*', 'main']);
    for (const branch of Object.values(policy.branches)) {
      expect(branch.require).toEqual(['#check-static', '#check-openspec']);
    }

    const crate = tasks('crate/moon.yml');
    expect(tagged(crate, 'check-static')).toEqual(['format', 'lint', 'typecheck']);
    expect(crate.test.script).toBe('cargo test --locked --offline && cargo package --locked --offline --allow-dirty');
    expect(tagged(tasks('moon.yml'), 'check-static')).toEqual([
      'format',
      'licenses',
      'lint',
      'lint-structure',
      'typecheck',
    ]);
    // A gate whose policy, at its branch's revision, still names
    // `bun run check` runs the same static tasks (docs/adr/0005).
    expect(manifest.scripts.check).toBe("moon run ':#check-static'");
  });
});
