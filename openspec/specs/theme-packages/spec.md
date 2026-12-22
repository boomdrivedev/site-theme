# theme-packages Specification

## Purpose
The theme is one set of files given two ways: the npm package that a
site and the cloud's design system take, and the Rust crate that a tool
serves its own page from, so each page takes the same bytes
(`site-theme-holds-each-acts-look-words-keys-and-test`).

## Requirements

### Requirement: The npm package exports each act file

`package.json` SHALL export `./acts.css`, `./acts.json`, `./fonts.css`,
`./review.js` and `./act-tests.js`, each the file of that name under
`src/`, beside the exports it has today. The package's files SHALL hold
no source of the crate.

#### Scenario: Each export resolves by the package's name

- **WHEN** the packages check resolves `@agentplot/site-theme/acts.css`, `/acts.json`, `/fonts.css`, `/review.js` and `/act-tests.js`
- **THEN** each resolves to its file under `src/`, and each export that the package had before still resolves

#### Scenario: The npm package's files

- **WHEN** the packages check lists the files that bun would pack from a copy of the tree, its manifest given a version as timber's npm projection gives one
- **THEN** they hold each exported file and no `.rs` file

### Requirement: The npm manifest names no version

`package.json` SHALL name no version, not even `0.0.0`
(`no-file-of-a-tree-carries-a-version`): timber's npm projection gives
the package its version before it packs it, and a site takes the
package from Git at a tag.

#### Scenario: The npm manifest

- **WHEN** the packages check reads `package.json`
- **THEN** it has no `version` field

### Requirement: The crate gives the same files' bytes

The crate `site-theme` SHALL give the bytes of `tokens.css`, `acts.css`,
`acts.json`, `review.js` and `act-tests.js` as they are under `src/`,
each by its file name, and the list of every file with its name, so a
tool serves them side by side under one folder.

#### Scenario: Each file as the tree holds it

- **WHEN** the crate's tests compare each file that the crate gives with the file of that name under `src/`
- **THEN** each holds the same bytes, and the list names the five files once each

#### Scenario: Each import resolves among the crate's files

- **WHEN** the crate's tests read each relative import that a file of the list makes
- **THEN** each names a file of the list, such as `acts.css`'s `./tokens.css` and `review.js`'s `./acts.json`

### Requirement: The crate packs whole

The crate SHALL pack, as Cargo packs it, with every file that it gives,
and the packed crate SHALL build. It SHALL hold no other file but its
manifest, its source, the README, the two licences and the records that
Cargo writes into every package: `Cargo.toml.orig`, `Cargo.lock` and
`.cargo_vcs_info.json`.

#### Scenario: The packed crate

- **WHEN** `crate:test` packs the crate
- **THEN** Cargo's list of the package holds the five files, `crate/lib.rs`, `Cargo.toml`, `README.md`, `LICENSE-MIT` and `LICENSE-APACHE`, its only other files are Cargo's own records, `Cargo.toml.orig`, `Cargo.lock` and `.cargo_vcs_info.json`, and the packed crate builds

### Requirement: The crate names no version and depends on no crate

`Cargo.toml` SHALL name no version (`no-file-of-a-tree-carries-a-version`)
and SHALL name the licence `MIT OR Apache-2.0`. The crate SHALL depend
on no other crate, so the licence check of the tree that bun installs
reads every dependency of the theme.

#### Scenario: The manifest

- **WHEN** the crate's tests read `Cargo.toml` and `Cargo.lock`
- **THEN** the manifest's package has no `version` and the licence `MIT OR Apache-2.0`, and the lock names the package `site-theme` alone

### Requirement: The crate's checks are tasks of its moon project

The crate SHALL be moon's project `crate`. Its test task SHALL test the
crate and pack it with the Rust release that devenv.nix pins, with the
lock as it is. Its format, lint and typecheck tasks SHALL carry the tag
`check-static`, which the gate requires, and its test task SHALL not
(the user, 2026-12-03: no slow test runs in any gate).

#### Scenario: The crate's test task

- **WHEN** `crate:test` runs in the devenv shell
- **THEN** it runs the crate's tests and packs the crate, and fails where either fails

#### Scenario: The gate runs the crate's static checks alone

- **WHEN** the packages check reads `.config/sluice.toml` and `crate/moon.yml`
- **THEN** each branch requires `#check-static` and `#check-openspec` alone, and the crate's format, lint and typecheck carry that tag and its test does not
