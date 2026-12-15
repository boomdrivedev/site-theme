// The change check's cases, each a scratch tree of its own whose
// openspec/ holds the repository's configuration and the changes a case
// names. Each runs scripts/check-changes.sh with the openspec that the
// devenv shell puts on the path.

import { afterEach, describe, expect, test } from 'bun:test';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const repository = join(import.meta.dir, '..');
const script = join(import.meta.dir, 'check-changes.sh');

const trees: string[] = [];
afterEach(() => {
  for (const tree of trees.splice(0)) rmSync(tree, { recursive: true, force: true });
});

// A tree holding openspec/config.yaml, empty specs and archive folders,
// and each file named, at its path under openspec/.
function tree(files: Record<string, string> = {}): string {
  const root = mkdtempSync(join(tmpdir(), 'changes-'));
  trees.push(root);
  for (const dir of ['specs', 'changes/archive']) mkdirSync(join(root, 'openspec', dir), { recursive: true });
  copyFileSync(join(repository, 'openspec', 'config.yaml'), join(root, 'openspec', 'config.yaml'));
  for (const [path, text] of Object.entries(files)) {
    const file = join(root, 'openspec', path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return root;
}

const proposal = `## Why

The family's sites need one strip across the top that names every member of the family.

## What Changes

- Add the family bar.

## Capabilities

### New Capabilities

- \`family-bar\`: the strip naming the family.

### Modified Capabilities

None.

## Impact

src/FamilyBar.astro.
`;

const purpose = `## Purpose

The strip across the top of every site of the family, naming each member and marking the current one.

`;

const requirement = `## ADDED Requirements

### Requirement: The bar names each member

The family bar SHALL name each member of the family list, the current member marked.

#### Scenario: The current member is marked

- **WHEN** a page draws the bar for sluice
- **THEN** sluice is marked as current
`;

const tasks = `## 1. Bar

- [ ] 1.1 Draw the bar
`;

// The files of one change named \`name\`, whose spec is \`spec\`.
function change(name: string, spec: string): Record<string, string> {
  return {
    [`changes/${name}/proposal.md`]: proposal,
    [`changes/${name}/specs/family-bar/spec.md`]: spec,
    [`changes/${name}/tasks.md`]: tasks,
  };
}

function run(...args: string[]) {
  const ran = Bun.spawnSync(['sh', script, ...args], { stdout: 'pipe', stderr: 'pipe' });
  return { code: ran.exitCode, out: ran.stdout.toString(), err: ran.stderr.toString() };
}

describe('the change check', () => {
  test('passes a tree with no open change', () => {
    const ran = run(tree());
    expect(ran.err).toBe('');
    expect(ran.code).toBe(0);
    expect(ran.out).toContain('changes: 0 open');
  });

  test('passes a change that archives to a spec with its purpose', () => {
    const root = tree(change('add-bar', purpose + requirement));
    const ran = run(root);
    expect(ran.err).toBe('');
    expect(ran.code).toBe(0);
    expect(ran.out).toContain('changes: 1 open');
  });

  test('leaves the tree as it was', () => {
    const root = tree(change('add-bar', purpose + requirement));
    expect(run(root).code).toBe(0);
    expect(readdirSync(join(root, 'openspec', 'specs'))).toEqual([]);
    expect(readdirSync(join(root, 'openspec', 'changes')).sort()).toEqual(['add-bar', 'archive']);
  });

  test('fails a new capability whose spec would archive with a placeholder purpose', () => {
    const ran = run(tree(change('add-bar', requirement)));
    expect(ran.code).toBe(1);
    expect(ran.err).toContain('add-bar would not archive cleanly: the spec family-bar it writes');
  });

  test('fails a change whose requirement has no scenario', () => {
    const bare = purpose + requirement.slice(0, requirement.indexOf('#### Scenario'));
    const ran = run(tree(change('add-bar', bare)));
    expect(ran.code).toBe(1);
    expect(ran.err).toContain('the open changes fail openspec validate --changes --strict');
  });

  test('reads no archived change as open', () => {
    const ran = run(tree(change('archive/2026-12-01-add-bar', requirement)));
    expect(ran.code).toBe(0);
    expect(ran.out).toContain('changes: 0 open');
  });

  test('takes one folder at most', () => {
    const ran = run('a', 'b');
    expect(ran.code).toBe(2);
    expect(ran.err).toContain('usage: scripts/check-changes.sh [<root>]');
  });
});
