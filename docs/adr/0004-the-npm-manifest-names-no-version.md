---
number: 4
title: The npm manifest names no version
status: proposed
date: 2026-12-15
decision-makers:
- the code stage of the fix site-theme-gives-each-act-its-look--a-moon-workspace-and-a-tree-version-of-0-0-0
---

# The npm manifest names no version

Status: proposed, until the user has seen it as a record. The choice is
the code stage's own, made on the rule as written and cheap to change:
one field of `package.json` and one case of the packages check.

Deciders: the code stage of the fix
`site-theme-gives-each-act-its-look--a-moon-workspace-and-a-tree-version-of-0-0-0`.

Sources: `no-file-of-a-tree-carries-a-version@18dd08b92756`;
`a-version-is-timbers-name-for-a-landing-and-beta-and-stable-share-it@d130dd4a3ec3`;
blueprints' `design/timber/requirements.md`, C.11 Projections.

## Context and problem statement

`package.json` named the version `0.1.0`, which breaks
`no-file-of-a-tree-carries-a-version`: no file of a tree carries a
version, "not even a placeholder such as `0.0.0`", and a manifest leaves
its version out where its ecosystem allows it, `package.json` among
them. timber's npm projection gives the package its version with
`npm pkg set` before `npm pack`. The fix's brief asked for `0.0.0`, as
timber-action's `action/package.json` names it.

Two things read the manifest in the tree. A site takes the package from
Git at a tag (`github:agentplot/site-theme#v0.1.0`), and bun installs a
Git dependency whose manifest names no version. The packages check
lists the files that `bun pm pack --dry-run` packs, and bun refuses to
pack a manifest with no version.

## Considered options

1. The manifest names no version. The packages check packs a copy of
   the tree whose manifest it gives a version, as timber's projection
   does, and fails a manifest in the tree that names one.
2. The manifest names `0.0.0`, as the brief and timber-action's
   manifest have it.
3. The manifest keeps `0.1.0`.

## Decision outcome

Option 1. It is the one the rule allows: the rule's own list names
`0.0.0` written into a tracked file as a break, and on 2026-12-11 the
person said "We should never be putting 0.0.0 on the branch." Option 2
would leave the break that the fix is for. Option 3 is the break.

The packages check now packs a copy of each file that git tracks or
would track, with the version `1.2.3` written into the copy's manifest
alone. A second case fails a `version` field in `package.json`.

### Consequences

- A site that installs the theme from Git at a tag gets a manifest with
  no version. bun records the tag's commit, as it did before.
- timber-action's `action/package.json` names `0.0.0` and breaks the
  same rule. That repository's fix is its own.
