---
number: 5
title: moon runs each check, and the gate requires the static ones
status: proposed
date: 2026-12-15
decision-makers:
- the code stage of the fix site-theme-gives-each-act-its-look--a-moon-workspace-and-a-tree-version-of-0-0-0
---

# moon runs each check, and the gate requires the static ones

Status: proposed, until the user has seen it as a record. The brief of
the fix gave the workspace, its two projects, their four tasks and what
the gate runs. The layout of the projects, the tools of each task and
where the licence check, the specs and the changes go are the code
stage's own choices. Each is cheap to change: a moon.yml, a tag or one
file's place.

Deciders: the code stage of the fix
`site-theme-gives-each-act-its-look--a-moon-workspace-and-a-tree-version-of-0-0-0`.

Sources: the user's rule that every part of a repository with its own
language or tooling is a project of the repository's task runner, with
one task for each check, format, lint, typecheck and test, and that a
script run by hand is no verification; the user, 2026-12-03: "We still
want Crew, Flume, and Sluice running but we do not want the slow tests
running anywhere."; `a-tools-dependencies-leave-its-license-free`;
sluice's moon runner, which reads moon 2.6 or later; staging-lib's,
eddy's and timber-action's moon workspaces.

## Context and problem statement

The theme's checks were package.json scripts. `bun run check` ran them
all, and it was sluice's one required check on every branch: the licence
of each dependency, the specs, the open changes, the checks' cases, the
crate's tests and packing, the demo's build and the browser tests. No
check of format, lint or types ran at all. This broke two of the user's
rules: the checks were not tasks of a task runner, and the gate ran
tests.

The npm package and the crate share the tree's root: `package.json` and
`Cargo.toml` both sit there, and the crate gives the package's files
under `src/` by `include_str!`. moon reads one `moon.yml` from each
project's folder, so two projects at the root would share one set of
tasks. Cargo packs no file from outside the crate's folder, so the
crate's manifest cannot leave the root.

## Considered options

For the layout:

1. The package is the project at the root. The crate's Rust, `lib.rs`,
   moves to `crate/`, the crate's project, beside its `moon.yml`, and
   `Cargo.toml` stays at the root, where Cargo finds it from `crate/`.
2. The crate's project is `src/`, where `lib.rs` was, and the npm
   package leaves `src/moon.yml` out of its files.
3. A folder that holds the crate's `moon.yml` alone.

For what the gate requires:

1. The tasks tagged `check-static`: each project's format, lint and
   typecheck, and the licence check.
2. Each project's format, lint and typecheck alone.

## Decision outcome

Layout option 1. Each project's folder holds its own language: `src/`
holds the files that both the package and the crate give, and `crate/`
holds the crate's Rust. Option 2 puts the crate's tasks in the folder of
the package's files, and option 3 leaves the crate's source outside its
project.

Gate option 1, as every kit of the family tags it. The licence check
reads installed manifests and runs nothing, so the user's rule leaves it
in the gate, and `a-tools-dependencies-leave-its-license-free` asks a
gate to fail a dependency that binds the licence.

The tasks:

| project | format | lint | typecheck | test |
|---|---|---|---|---|
| `package` | Biome, by `biome.json` | Biome's recommended lints | `astro check`, by `tsconfig.json` | the checks' cases, then the browser tests against the built demo |
| `crate` | `cargo fmt --check` | `cargo clippy -D warnings` | `cargo check` | `cargo test`, then `cargo package` |

`package` also has `licenses` (`check-static`) and `openspec`, tagged
`check-openspec` alone, which the gate requires too. It runs
plugin-openspec's program `check-openspec` over the specs and the open
changes (`the-specs-check-is-one-plugins-check-that-sluice-runs`,
`the-open-changes-check-is-one-plugins-check-that-sluice-runs`).
`install` and the demo's `build` carry no tag: they check nothing, and
the tasks that need them depend on them. Every other check carries
`check-fast`, which `moon run ':#check-fast'` runs.

The typecheck brings `@astrojs/check`, TypeScript and bun's types, at
the versions eddy pins. tslib comes with them under 0BSD, which joins
the permissive licences of `licenses.toml`. moon is 2.6.1 through proto,
as `.prototools` pins it and as the family's kits install it: nixpkgs
gives 2.5.3, below the oldest moon that sluice's moon runner reads.

This record replaces the gate's command that
[0002](0002-the-licence-check-reads-each-installed-package-json-with-a-script-of-the-themes-own.md)
named. The script that 0002 chose is now `package:licenses`.

### Consequences

- A merge no longer runs the browser tests or packs the crate. An agent
  runs `moon run ':#check-fast' ':#check-openspec'` before it submits.
- sluice reads a branch's policy at the branch's revision
  (`a-branchs-policy-is-one-toml-file-read-at-the-branchs-revision`).
  The bolt that takes this change, and main when the bolt lands, still
  require `bun run check` until the change is on them. So package.json
  keeps a `check` script, `moon run ':#check-static'`, and those gates
  run the same static checks as this policy. Once main's policy names
  moon, no gate runs the script, and a later change can remove it.
- Biome's recommended lints warn about non-null assertions and `any` in
  the checks and the tests. The lint task fails on an error alone, as
  Biome's does by default.
