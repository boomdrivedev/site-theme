---
number: 2
title: The licence check reads each installed package.json with a script of the theme's own
status: proposed
date: 2026-12-12
decision-makers:
- the code stage of the chore site-theme-is-licensed-mit-or-apache-2-0
---

# The licence check reads each installed package.json with a script of the theme's own

Status: proposed, until the user has seen it as a record. The choice is
the chore's code stage's own, made on the rule written and cheap to
change: one script, one list and the gate's command.

Deciders: the code stage of the chore
`site-theme-is-licensed-mit-or-apache-2-0`.

Sources: `a-tools-dependencies-leave-its-license-free@76620f367e51`;
the theme's record 0001; the family's `deny.toml`, as boom keeps it.

## Context and problem statement

The theme's gate must fail a dependency that the build resolves when it
has no licence, or a licence that would bind the theme's own
(`a-tools-dependencies-leave-its-license-free`). The family's Rust tools
read their crates with cargo-deny and a `deny.toml`. The theme is a bun
package: its dependencies are npm packages, and `bun.lock` holds no
licence. sluice's gate on the theme ran one command, `bun run demo:build`.

## Considered options

1. A script of the theme's own, `scripts/licenses.ts`, run by the bun
   that devenv.nix pins, that reads the `license` of each package.json
   under `node_modules` as an SPDX expression against a list in
   `licenses.toml`, with its cases in `scripts/licenses.test.ts`.
2. An npm licence checker, such as `license-checker`, as a dev
   dependency.
3. Each package's licence read from the npm registry, for every package
   of `bun.lock`, every host's builds among them.

## Decision outcome

Option 1. It needs no tool beyond bun, which the gate already has, and
no network. `licenses.toml` holds the family's list and its exceptions
by name, as `deny.toml` does for the Rust tools, so the two read alike.
It reads every package bun installed, the demo's and the dev
dependencies' among them, as cargo-deny reads dev-dependencies, and
fails a tree with no `node_modules` or without one of `package.json`'s
dependencies, so it never passes on nothing.

Option 2 adds a dependency tree of its own to read, for a parse of a
page of code. Option 3 reads every host's builds, as cargo-deny reads
every target, but needs the network in the gate and a cache of what it
read.

The gate's one command becomes `bun run check`: `bun run licenses`, then
`bun run test`, the check's cases, then `bun run demo:build`. sluice's
`required` names the command, so each branch requires `bun run check`.

### Consequences

- A package that bun installs only on another host, such as another
  host's build of lightningcss, is read on the host that installs it, not
  on the gate's.
- An exception in `licenses.toml` that lets no installed package through
  is named in a warning, not a failure, since a build for another host
  may need it.
- A package that names its licence only in a file, with no `license` in
  its package.json, fails until a change reads it in.
