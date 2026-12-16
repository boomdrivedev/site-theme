// The licence check's cases, each a scratch tree of its own whose
// node_modules holds packages under a licence on the list or off it.

import { afterEach, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { check, licenseOf, parse, permits, type Policy } from './licenses';

const policy: Policy = {
  allow: ['MIT', 'Apache-2.0', 'ISC'],
  exceptions: [
    { package: '@fonts/plex', allow: ['OFL-1.1'] },
    { package: 'native-*', allow: ['MPL-2.0'] },
  ],
};

const trees: string[] = [];
afterEach(() => {
  for (const tree of trees.splice(0)) rmSync(tree, { recursive: true, force: true });
});

// A tree whose package.json takes each top-level package as a dependency,
// with each package's package.json at its path under node_modules.
function tree(packages: Record<string, Record<string, unknown>>): string {
  const root = mkdtempSync(join(tmpdir(), 'licenses-'));
  trees.push(root);
  const dependencies: Record<string, string> = {};
  for (const [path, manifest] of Object.entries(packages)) {
    const dir = join(root, 'node_modules', path);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: '1.0.0', ...manifest }));
    if (!path.includes('/node_modules/')) dependencies[manifest.name as string] = '1.0.0';
  }
  writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'theme', dependencies }));
  return root;
}

const failed = (root: string) =>
  check(root, policy)
    .failures.map((f) => f.pkg)
    .sort();

describe('the check', () => {
  test('passes a tree whose every licence is on the list', () => {
    const root = tree({ a: { name: 'a', license: 'MIT' }, b: { name: 'b', license: 'ISC' } });
    expect(check(root, policy)).toEqual({ packages: 2, failures: [], unused: ['@fonts/plex', 'native-*'] });
  });

  test('fails a package under GPL-3.0', () => {
    const root = tree({ a: { name: 'a', license: 'MIT' }, gpl: { name: 'gpl', license: 'GPL-3.0-only' } });
    expect(failed(root)).toEqual(['gpl@1.0.0']);
  });

  test('fails a package that names no licence', () => {
    const root = tree({ none: { name: 'none' }, seeit: { name: 'seeit', license: 'SEE LICENSE IN LICENSE.txt' } });
    expect(failed(root)).toEqual(['none@1.0.0', 'seeit@1.0.0']);
  });

  test('reads a package nested in another package', () => {
    const root = tree({
      a: { name: 'a', license: 'MIT' },
      'a/node_modules/deep': { name: 'deep', license: 'AGPL-3.0-only' },
    });
    expect(failed(root)).toEqual(['deep@1.0.0']);
  });

  test("reads bun's isolated store", () => {
    const root = tree({ a: { name: 'a', license: 'MIT' } });
    const stored = join(root, 'node_modules', '.bun', 'deep@1.0.0', 'node_modules', 'deep');
    mkdirSync(stored, { recursive: true });
    writeFileSync(join(stored, 'package.json'), JSON.stringify({ name: 'deep', version: '1.0.0', license: 'GPL-2.0' }));
    symlinkSync(stored, join(root, 'node_modules', 'deep'));
    expect(failed(root)).toEqual(['deep@1.0.0']);
  });

  test('allows an exception only to the package it names', () => {
    const root = tree({
      '@fonts/plex': { name: '@fonts/plex', license: 'OFL-1.1' },
      '@fonts/other': { name: '@fonts/other', license: 'OFL-1.1' },
    });
    const result = check(root, policy);
    expect(result.failures.map((f) => f.pkg)).toEqual(['@fonts/other@1.0.0']);
    expect(result.unused).toEqual(['native-*']);
  });

  test('allows a name ending in * to each package it begins', () => {
    const root = tree({
      'native-linux-x64': { name: 'native-linux-x64', license: 'MPL-2.0' },
      'native-darwin-arm64': { name: 'native-darwin-arm64', license: 'MPL-2.0' },
      nativity: { name: 'nativity', license: 'MPL-2.0' },
    });
    expect(failed(root)).toEqual(['nativity@1.0.0']);
  });

  test('fails a tree with no node_modules', () => {
    const root = mkdtempSync(join(tmpdir(), 'licenses-'));
    trees.push(root);
    expect(check(root, policy).failures).toHaveLength(1);
  });

  test('fails a dependency that bun has not installed', () => {
    const root = tree({ a: { name: 'a', license: 'MIT' } });
    const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    manifest.devDependencies = { missing: '1.0.0' };
    writeFileSync(join(root, 'package.json'), JSON.stringify(manifest));
    expect(failed(root)).toEqual(['missing']);
  });
});

describe('an SPDX expression', () => {
  const allowed = (id: string) => ['MIT', 'Apache-2.0'].includes(id);
  const reads = (text: string) => {
    const expr = parse(text);
    return expr && permits(expr, allowed);
  };

  test('passes on one side of an OR', () => {
    expect(reads('(MIT OR GPL-3.0-only)')).toBe(true);
    expect(reads('GPL-3.0-only OR Apache-2.0')).toBe(true);
  });

  test('fails on one side of an AND', () => {
    expect(reads('MIT AND GPL-3.0-only')).toBe(false);
    expect(reads('MIT AND Apache-2.0')).toBe(true);
  });

  test('binds AND tighter than OR', () => {
    expect(reads('GPL-3.0-only AND MIT OR Apache-2.0')).toBe(true);
    expect(reads('GPL-3.0-only AND (MIT OR Apache-2.0)')).toBe(false);
  });

  test('reads <id> WITH <exception> and <id>+ as <id>', () => {
    expect(reads('Apache-2.0 WITH LLVM-exception')).toBe(true);
    expect(reads('GPL-2.0 WITH Classpath-exception-2.0')).toBe(false);
    expect(reads('Apache-2.0+')).toBe(true);
  });

  test('reads nothing it cannot parse', () => {
    for (const text of ['', 'MIT OR', '(MIT', 'MIT)', 'OR MIT', 'MIT Apache-2.0', 'MIT WITH']) {
      expect(parse(text)).toBeNull();
    }
  });
});

describe("a package.json's licence", () => {
  test('is its license, or the older forms', () => {
    expect(licenseOf({ license: 'MIT' })).toBe('MIT');
    expect(licenseOf({ license: { type: 'ISC' } })).toBe('ISC');
    expect(licenseOf({ licenses: [{ type: 'MIT' }, { type: 'Apache-2.0' }] })).toBe('(MIT) OR (Apache-2.0)');
    expect(licenseOf({})).toBeNull();
    expect(licenseOf({ licenses: [] })).toBeNull();
  });
});

// licenses.toml parses to the policy the check reads.
test("licenses.toml is the check's policy", () => {
  const read = Bun.TOML.parse(readFileSync(join(dirname(import.meta.dir), 'licenses.toml'), 'utf8')) as Policy;
  expect(read.allow).toContain('MIT');
  for (const e of read.exceptions) expect(e.allow.length).toBeGreaterThan(0);
});
