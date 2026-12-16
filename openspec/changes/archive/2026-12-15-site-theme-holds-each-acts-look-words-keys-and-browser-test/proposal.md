# Proposal

## Why

An act that more than one page offers has one design: the same look, the
same words in each of its states and the same keys on every page
(`each-act-has-one-design-on-every-page`). Today the cloud's note box is a
copy of boom page's, made by hand, and boom page has colours of its own.
The person chose site-theme, the family's open package, to hold each act's
look, words, keys and browser test, so that every page takes them from one
place (`site-theme-holds-each-acts-look-words-keys-and-test`). boom page,
Rollway's page, timber's status page and the cloud's design system wait on
these files before they can drop their own copies.

## What Changes

- Add `src/acts.json`: each act that a review offers (a note, the sending
  of the notes, an accept, a send back and a drop), with its label, its
  key, its fields with their labels, and its words while it waits, once it
  fails and for what to do next; the shared lines of the wait for a key;
  and the keys that move the review's one cursor
  (`one-cursor-walks-a-review-by-keys-on-every-page`,
  `the-wait-for-a-key-reads-the-same-on-every-page`).
- Add `src/acts.css`: the parts of each act (the walked paragraph, the
  note, the round's three answers, the wait for a key, a refusal and the
  key sheet), drawn from the `--ap-*` tokens alone
  (`style-comes-from-one-set-of-tokens`).
- **BREAKING** `src/tokens.css` holds the tokens alone, with a scale of
  space and of text size for the acts; the font imports move to a new
  `src/fonts.css`. `base.css`, `starlight.css`, `FamilyBar.astro` and
  `Family.astro`, each of which imports `tokens.css` today, import
  `fonts.css` too, so a site that takes any of them sees no change. A site
  that imports `tokens.css` alone imports `fonts.css` beside it.
- Add `src/review.js`: a script, with no build step, that walks a review
  by keys on a page that a tool draws in HTML, and keeps a closed note's
  words as a draft through a reload
  (`no-page-loses-what-a-person-has-typed`).
- Add `src/act-tests.js`: one browser test for each act, a function that
  a page's own suite hands a Playwright page, whatever runs the suite
  (`what-a-person-does-on-a-page-is-proved-in-a-browser`).
- Add a reference page of a review and a browser check,
  `bun run browser`, that serves the page with the theme's files as a
  tool serves them and runs each act's test and the review's keys against
  it in Chromium.
- Give the files through both packages: `package.json` exports each new
  file, and a Rust crate, `site-theme`, at the repository's root gives
  the same files' bytes. Its manifest names no version
  (`no-file-of-a-tree-carries-a-version`). A new check, `bun run crate`,
  tests the crate and packs it as Cargo packs it. devenv.nix pins the
  Rust release that runs it.

## Capabilities

### New Capabilities

- `act-words-and-keys`: `acts.json`, the one source of each act's label,
  key, fields and words in each state, and of the review cursor's keys.
- `act-look`: `acts.css`, the parts of each act drawn from the tokens
  alone, and the tokens and fonts that it reads.
- `review-keys`: `review.js`, the cursor that walks a review by keys on a
  page that a tool draws, and the drafts that it keeps.
- `act-browser-tests`: `act-tests.js`, the browser test of each act that
  each page's suite runs against itself, proved against site-theme's
  reference page.
- `theme-packages`: the npm package and the Rust crate, which give the
  same files and name no version.

### Modified Capabilities

None. `openspec/specs` holds no spec yet.

## Impact

- New files: `src/acts.json`, `src/acts.css`, `src/fonts.css`,
  `src/review.js`, `src/act-tests.js`, `src/lib.rs`, `Cargo.toml`,
  `Cargo.lock`, the reference page and the browser tests under
  `tests/browser/`, and `scripts/acts.ts` with the cases of
  `scripts/acts.test.ts` and `scripts/packages.test.ts`.
- Changed files: `src/tokens.css`, `src/base.css`, `src/starlight.css`,
  `src/FamilyBar.astro`, `src/Family.astro`,
  `package.json` (exports, files, and the scripts `browser` and `crate`
  in `bun run check`), `devenv.nix`, `devenv.yaml` and `devenv.lock` (the
  Rust release), `.gitignore`
  (`target/`) and `README.md`.
- The gate, `bun run check`, runs two more checks: `bun run browser` and
  `bun run crate`. sluice's policy does not change.
- Each page that offers an act takes these files: boom page, Rollway's
  page and timber's status page through the crate, and the cloud's design
  system and its catalogue of acts through the npm package. Their own
  changes are in their own repositories.
- timber's declaration of site-theme as a component that it publishes
  (`.config/timber.toml`, the build tasks that pack each output, and the
  job that runs the publish) is not in this change. Until it lands, a
  site takes the package from GitHub at a tag, and a tool takes the crate
  from Git at the same tag.
