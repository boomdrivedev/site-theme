# Design

## Context

See proposal.md for why. The package today ships `.astro`, `.ts` and
`.css` that a site's Astro compiles, and takes nothing from Rust. Its
checks are scripts in `package.json` that `bun run check` runs; it has no
moon workspace and no `.config/timber.toml`. `tokens.css` holds the
tokens and imports the fonts from `@fontsource`, which only a bundler
resolves. Playwright and its Chromium come from devenv.nix and already
drive the demo's screenshots (`demo/scripts/shots.ts`).

This design relies on:

- **blueprints**, `design/research/2026-12-14-how-every-page-shares-one-design-for-each-act.md`:
  part 1 (the three files, the two publications and the browser test of
  each act), part 3 (the review's keys, a note on a whole paragraph,
  dictation), part 4 (one touch at the end of a review) and part 5 (the
  wait's lines); and its table of work by repository, site-theme's row.
- **blueprints**, `books/timber/src/publishing.md`, "The version": a
  build never knows the version, and timber's projections write it when
  they pack.
- **Boom**: `site-theme-holds-each-acts-look-words-keys-and-test@75e54eab18ed`,
  `each-act-has-one-design-on-every-page@286ddbd5e8f7`,
  `one-cursor-walks-a-review-by-keys-on-every-page@a328582c94ac`,
  `the-wait-for-a-key-reads-the-same-on-every-page@456e5e9e7020`,
  `what-a-person-does-on-a-page-is-proved-in-a-browser@55d3c88face1`,
  `a-note-on-the-page-is-on-a-whole-paragraph@aa85f84986c1`,
  `a-note-takes-no-touch-and-the-end-of-a-round-takes-one@abe1207a985b`,
  `no-page-loses-what-a-person-has-typed@d1b0a6e98651`,
  `a-wait-or-a-failure-shows-where-the-person-acted@7b25f335a677`,
  `each-field-says-what-it-takes-in-the-persons-words@5ea83f6f1290`,
  `style-comes-from-one-set-of-tokens@2c4631cb9901`,
  `each-open-tool-serves-a-page-of-its-own-and-boomdrive-local-runs-the-clouds-app@8ec76cdcbab5`,
  `no-file-of-a-tree-carries-a-version@18dd08b92756`,
  `a-tools-dependencies-leave-its-license-free@76620f367e51`,
  `an-act-a-page-lets-go-leaves-nothing-running@e0f44fe618df`,
  `tools-at-their-pinned-versions@274efe1244ff` and
  `wrong-input-is-one-table-of-cases-for-each-input@6bd7d05b989d`.

It departs from three, each named in the decision that departs:

- `each-part-is-a-moon-project@561ca40fb85c`: the crate is no moon
  project (decision 8).
- The shape of `acts.json` that the decision's example draws (decision 1).
- `no-file-of-a-tree-carries-a-version@18dd08b92756`, for
  `package.json`'s `"version"` alone, which predates this change
  (decision 9).

## Goals / Non-Goals

**Goals:**

- Each act that a review offers has its words and keys in one file, its
  look in one stylesheet, and its proof in one browser test, which a
  React page and a page drawn in HTML both use.
- A tool serves the files from the crate with no bundler: every import
  that a file makes resolves to a file served beside it.

**Non-Goals:**

- timber's declaration of site-theme as a component, and its publish
  (decision 9).
- The family's faces on a tool's page (decision 7).
- The acts that one page alone offers, such as the cloud's answer to a
  question from work in progress
  (`each-act-has-one-design-on-every-page` binds an act that more than
  one page offers). Each joins `acts.json` in the change that gives a
  second page the act.
- Drawing a wait or a failure: the tool draws its wait and its failure
  in the markup of decision 2, with the words of `acts.json`; the script
  walks keys alone.
- A demo page of the acts. The reference review of decision 6 is the
  page that proves them; a demo page would draw the same parts a second
  time.

## Decisions

### 1. `acts.json` nests the acts beside the cursor and the wait

```json
{
  "cursor": {
    "previous": { "label": "Previous paragraph or item", "key": "ArrowUp", "also": ["k"] },
    "next": { "label": "Next paragraph or item", "key": "ArrowDown", "also": ["j"] },
    "into": { "label": "Into the item", "key": "ArrowRight", "also": ["l"] },
    "out": { "label": "Out to the list", "key": "ArrowLeft", "also": ["h"] },
    "keys": { "label": "Every key", "key": "?" }
  },
  "acts": {
    "note": {
      "label": "Note", "key": "Enter", "also": ["n"], "signs": false,
      "fields": [{ "name": "words", "label": "Your note on ¶{n}" }],
      "save": { "key": "Mod+Enter", "label": "Save" },
      "close": { "key": "Escape", "words": "Your words stay here as a draft." },
      "fails": { "not-saved": ["Your note wasn't saved.", "Your words are still here. Save it again."] }
    },
    "accept": {
      "label": "Accept", "key": "y", "signs": true,
      "waits": {
        "security-key": "Touch your security key to accept.",
        "passkey": "Use your passkey to accept."
      },
      "fails": {
        "timeout": ["The signature timed out.", "Try again, then touch your key when it blinks."],
        "no-key": ["The page couldn't reach {key}.", "Check that it's plugged in, then try again."]
      }
    }
  },
  "wait": {
    "left": "{time} left",
    "cancel": { "label": "Cancel", "key": "Escape" },
    "untouched": "This key signs with no touch."
  }
}
```

`send`, `send-back` and `drop` follow the specs
(`specs/act-words-and-keys`). A key is the browser's `KeyboardEvent.key`
name; `Mod+` means Command or Control on every system, since the decision
takes Command-Return or Control-Return. `{time}` is minutes and seconds,
`1:14`.

This departs from the decision's example, which draws each act at the
top of the file with one `key` and a lower-case "accept". The cursor's
keys and the wait's shared lines belong to no act, so the acts nest
under `acts` beside them; `also` carries a second key, such as `n` beside
Enter; and every label starts with a capital, as "Note" does in the same
example. `waits` gives one line for each kind of key, since the wait's
first line differs by kind ("Touch your security key" or "Use your
passkey") in `the-wait-for-a-key-reads-the-same-on-every-page`.

- Not taken: a fourth file for the cursor's keys. The decision names
  three files, and the key sheet lists the cursor's keys with the acts'.
- Not taken: the failures once, under `wait`. Each act keeps its own
  `fails`, as the decision draws it, so a page finds every word of an act
  under the act; the acts check holds the three answers' failures equal.

### 2. A page writes the act's markup; acts.css and review.js read it

One markup serves the look, the keys and the test, so a page writes
attributes and no class:

| Part | What the page writes |
|---|---|
| review | `data-ap-review` around it |
| list, item | `data-ap-list` around `data-ap-item="<id>"` elements |
| paragraph | `data-ap-paragraph="<n>"` and `tabindex="-1"` |
| note | `<form data-ap-note="<n>" hidden>` after its paragraph, with a `<label>` and a `<textarea name="words">`; `data-ap-state` is `saved` or `failed` once the page saves it |
| answers | `data-ap-answers` around `<button data-ap-act="accept">`, `"send-back"`, `"drop"`; `<button data-ap-act="send">` where the page sends notes |
| key hint | `<kbd>` in a control, with the act's key |
| wait | `data-ap-wait` in the answers, with lines `data-ap-line="do"`, `"key"`, `"left"`, `"untouched"`, and on a failure `"why"`, `"next"`, `"program"`; `<button data-ap-cancel>` |
| refusal | `data-ap-refusal`, with lines `"why"` and `"next"` |

review.js writes `aria-current="true"` on the marked paragraph or item,
`data-ap-draft` on a paragraph whose closed note holds words, and draws
the key sheet as `<dialog data-ap-keys>`. The README gives the table.

- Not taken: classes, as the cloud's `bd-` classes are. A test that finds
  a part by its class would pass a part drawn with another look;
  attributes name what a part is, and the cloud's React writes them as
  easily.

### 3. acts.css imports `./tokens.css`, and the fonts leave tokens.css

`acts.css` opens with `@import './tokens.css';`. Astro resolves it on a
site, and a browser resolves it on a tool's page that serves the two
files side by side. For that, `tokens.css` holds no import: the seven
`@fontsource` imports move to `fonts.css`, which `base.css`,
`starlight.css`, `FamilyBar.astro` and `Family.astro` import beside
`tokens.css`. `tokens.css` gains a space scale (`--ap-space-1` to
`--ap-space-6`), a text size scale (`--ap-text-xs`, `--ap-text-sm`) and a
hairline width (`--ap-hairline`), so `acts.css` writes no literal
(`style-comes-from-one-set-of-tokens`).

The acts check of `acts.css` reads it as text: no hex, `rgb()`, `hsl()`
or named colour, no number with a length unit but 0, no `font-family`
but a `var(--ap-font-…)`, and each `var(--ap-…)` defined in `tokens.css`.

- Not taken: `acts.css` with no import, linked after `tokens.css`. A page
  that forgets the tokens draws the acts with no colour.
- Not taken: `tokens.css` keeps the font imports and the crate strips
  them. The crate would give bytes that the tree does not hold.

### 4. review.js is a plain module that imports `./acts.json`

`review.js` is an ES module with no dependency, imported as written by a
page (`<script type="module" src=".../review.js">`) or by a bundler. It
reads the keys by `import acts from './acts.json' with { type: 'json' }`,
so a tool serves `acts.json` beside it with the type `application/json`.

- It finds the review by `data-ap-review` and takes keys on `document`
  while the focus is outside an `input`, a `textarea`, a `select` or a
  content-editable element, with no Alt, and no Command or Control but
  for `Mod+Enter`.
- Mod+Enter in a note's box calls the form's `requestSubmit()`, so the
  page's own handler saves it, with a script or with a plain POST; the
  script never reloads, redraws or navigates
  (`no-page-loses-what-a-person-has-typed`).
- A draft is kept in the tab's session storage under
  `ap-draft:<path>:<item>:<n>`, written on Escape and cleared once the
  page marks the note `saved`.
- y, b, d and Mod+Enter call `click()` on the page's control, which does
  the act and asks for the touch (`a-note-takes-no-touch-and-the-end-of-a-round-takes-one`).
  Escape during a wait clicks `data-ap-cancel`, and the page ends what
  it started for the act (`an-act-a-page-lets-go-leaves-nothing-running`).

- Not taken: local storage. A draft would outlive its tab, and boom
  page's origin changes with its port at each start.
- Not taken: the keys written into review.js. A key would then be
  written twice, and the cloud's React would read a third copy.

### 5. The act tests are plain functions handed a Playwright page

`act-tests.js` exports one async function for each act and one for the
cursor, each `(page, options)`, where `options.acts` is the parsed
`acts.json` from the caller's package, and the answers' options name the
key (`{ kind, name }`) and the end (`'cancel'` or
`{ fails: <cause>, program: <words> }`). Each drives the page with
Playwright's own calls on the page it is handed, and throws an `Error`
whose message names the act, the step and what it found. It imports
nothing, not even Playwright, so boom's test through Node, the cloud's
suite and bun's runner all call it, and the crate gives it as text that
a tool writes beside its own test.

- Not taken: Playwright Test's `test()` blocks. They run only under
  Playwright's runner, and its `expect` would be a dependency of the
  package.
- Not taken: TypeScript. A Rust tool's test would need a compiler to run
  it.

### 6. The reference review is served as a tool serves it

`tests/browser/` holds the reference review and list, `review.html`,
with a small script of the page's own that stands for a tool: it saves a
note in place, and on an answer shows the wait with the words of
`acts.json`, counts down, cancels, or fails as the page's query asks
(`?fails=timeout`). Other queries draw the departing pages that the
specs name: a note labelled otherwise, a wait with no key's name, and no
answer controls. `tests/browser/serve.ts` serves the page and the files
of `src/` from a Bun server as their bytes, and launches the Chromium of
devenv.nix as `shots.ts` does. `bun run browser`, which is
`bun test ./tests/browser`, holds the tests of the review's keys, the
look and the act tests, and one test of the built demo's faces, so
`bun run check` runs it after `bun run demo:build`.

- Not taken: the tests under `scripts/`. `bun run test` runs before the
  demo is built, and its cases test the theme's own scripts.
- Not taken: the demo's Astro page as the page under test. Vite bundles
  `review.js` and `acts.json` into one file, so the test would not prove
  the files as a tool serves them.

### 7. The crate gives the files; the faces stay with the npm package

`Cargo.toml` at the root names the package `site-theme`, edition 2024,
licence `MIT OR Apache-2.0`, no version and no dependency, with
`[lib] path = "src/lib.rs"` and an `include` list of the five files,
`src/lib.rs`, the README and the two licences. `src/lib.rs` gives
`TOKENS_CSS`, `ACTS_CSS`, `ACTS_JSON`, `REVIEW_JS` and `ACT_TESTS_JS` by
`include_str!`, and `FILES`, each file's name with its bytes. Its tests
compare each with the tree's file, follow each relative import among
`FILES`, and read the manifest and the lock. `Cargo.lock` is committed,
since `--locked` needs it; its `0.0.0` is Cargo's record for a manifest
that names no version, and names no release.
`package.json`'s `files` leaves `src/lib.rs` out.

`fonts.css` is not in the crate, since its imports name npm packages. A
tool's page draws the type in the tokens' fallback faces, `system-ui`
and `ui-monospace`, until the crate carries the faces.

- Not taken: the crate in its own folder. `cargo package` packs only
  files under the crate's folder, so it would need a copy of each file.
- Not taken: the faces' `woff2` files in the tree and the crate. It
  moves the family's fonts off `@fontsource` for every site, which is a
  change of its own.

### 8. The crate's checks are package.json scripts, not a moon project

`bun run crate` runs `cargo test --locked`, then
`cargo package --locked --allow-dirty`, which packs the crate and builds
the packed copy. devenv.nix pins the Rust release with devenv's
`languages.rust`, channel `stable` and an exact `version`, through the
`rust-overlay` input in devenv.yaml (`tools-at-their-pinned-versions`).
`.gitignore` adds `target/`.

This departs from `each-part-is-a-moon-project`: site-theme has no moon
workspace, and every check of it is a script that `bun run check` runs,
as the repository's OpenSpec context and sluice's policy hold. Bringing
the repository under moon is the work of the change that declares
site-theme to timber (decision 9), whose build seam is moon.

- Not taken: moon in this change. It would change the gate that sluice
  runs and every check's form, for a crate of one file.

### 9. timber's declaration is a change of its own

timber publishes what `.config/timber.toml` declares at a landed
revision, and builds each output through moon tasks whose task hashes
the landing's verdicts name (`books/timber/src/publishing.md`). site-theme
has neither, and its gate runs `bun run check`. So this change makes the
two packages whole, and a later change declares the component with an
npm output and a cargo output, the moon tasks that pack them, the gate
that names those tasks, and the job that runs the publish. That change
also takes `"version": "0.1.0"` out of `package.json`, as
`no-file-of-a-tree-carries-a-version` asks: until then a site installs
the package from GitHub at a tag that a person makes, and a tool takes
the crate from Git at the same tag.

- Not taken: the declaration here. It changes sluice's gate, adds moon
  and a CI job with its signers, none of which the acts need.
- Not taken: dropping the version here. bun's install from GitHub reads
  the package's manifest at the tag, and no landing has proved it with
  no version.

## Risks / Trade-offs

- [A site imports `tokens.css` alone and loses its faces] → The README's
  table and the plain-site example name `fonts.css`; every component a
  family site uses imports it, so a site with the bar keeps its faces.
- [Import attributes for JSON need Chromium 123, Firefox 138 or Safari
  17.2] → Every browser that a person of the family runs is newer; a
  bundler resolves the import for the cloud.
- [Each act's parts are drawn twice, in React and in a tool's HTML] →
  The act tests are the one proof of both, as the decision accepts.
- [A tool's page shows the fallback faces] → The tokens name the
  family's faces first, so a host that has them installed shows them.
- [Until timber's declaration lands, a page takes the files at a tag
  that a person makes] → The README says how, for npm and for Cargo.

## Open Questions

- The words of the cloud's other acts, such as the answer to a question
  from work in progress, join `acts.json` in the change that gives a
  second page that act.
