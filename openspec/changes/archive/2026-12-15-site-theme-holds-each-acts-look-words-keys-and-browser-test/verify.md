# Verify: site-theme-holds-each-acts-look-words-keys-and-browser-test

Verified on `change/site-theme-holds-each-acts-look-words-keys-and-browser-test`
at `373f0c4`, against `bolt/site-theme-gives-each-act-its-look` at `dd0b3d9`.

**Verdict: archived.** The checks pass. Every task is done. The change
validates under `--strict`. Each requirement and scenario of its five
specs is met by the work.

## The checks

`sluice exec bolt/site-theme-gives-each-act-its-look` ran once and
**passed**: 1 task, its result recorded for `373f0c4`. The task ran
`bun run check`:

| Script | Outcome |
|---|---|
| `licenses` | each of 282 packages leaves the theme free to be MIT OR Apache-2.0 |
| `specs` | no items found to validate (`openspec/specs` is empty before the archive) |
| `changes` | 1 open change, valid under `--strict` and archiving to specs that pass it |
| `test` | 60 pass, 0 fail, across 4 files |
| `crate` | 4 tests pass; `cargo package` packed 13 files and built the packed copy |
| `demo:build` | 15 pages built |
| `browser` | 32 pass, 0 fail, across 5 files |

## OpenSpec

Both commands ran in the devenv shell, as the repository runs every tool.

- `openspec instructions apply --change site-theme-holds-each-acts-look-words-keys-and-browser-test --json`:
  `state` is `all_done`. All 21 tasks, 1.1 to 7.4, are done.
- `openspec validate site-theme-holds-each-acts-look-words-keys-and-browser-test --strict`:
  `Change 'site-theme-holds-each-acts-look-words-keys-and-browser-test' is valid`.

## Each requirement against the work

### act-words-and-keys: met

`src/acts.json` holds each entry as written. `scripts/acts.test.ts`
proves each entry with `toEqual`, so a field that is not in a
requirement fails. `validateActs` names the entries and the key or
placeholder in each case of the table (snapshots). It finds no failure
in the file as written.

| Requirement | Scenarios | Proved by |
|---|---|---|
| One file holds every act of a review | Each act of a review has its entry | `acts.json` › each act of a review has its entry |
| The note's words | The note's entry | › the note's entry |
| The words for sending the notes | The send's entry | › the send's entry |
| The words of the round's three answers | What each answer asks while the key waits; The reasons are optional | › what each answer asks…; › the reasons are optional |
| The failures of a signature | Every answer fails in the same words | › every answer fails in the same words |
| The wait's shared lines | The wait's entry | › the wait's entry |
| The cursor's keys | The cursor's entry | › the cursor's entry |
| Every key is the browser's name and taken once | A key with another name; Two entries on one key; The file as written | `acts.json validates` › Return (names `accept` and `Return`), a drop on y (names `accept`, `drop` and `y`), the file as written |
| Words hold only the placeholders a page fills | An unknown placeholder | `acts.json validates` › {paragraph} (names `note` and `{paragraph}`) |

### review-keys: met

`src/review.js` imports `./acts.json` and builds its key map from that
file alone. It ignores a key held with Alt. It names a key held with
Command or Control as `Mod+<key>`, so only `Mod+Enter` matches. It takes
no key in a text field except the save key and the close key of a note's
box. `tests/browser/review.test.ts` runs each scenario on the reference
review that `serve.ts` serves as a tool serves it.

| Requirement | Scenario | Proved by |
|---|---|---|
| The script runs as served, with the keys of acts.json | A key changed in acts.json | `review keys: answers` › a key changed in acts.json (`serveActs`, accept on `a`, `y` does nothing) |
| Keys are taken only outside a text field | A letter typed in a note's box | `review keys: notes` › a letter typed in a note's box |
| Up and down walk the paragraphs | Walking down and back; At the last paragraph | `review keys: paragraphs` › both, with the scroll into view checked at 480×220 |
| Right and left step into an item and out to its list | Into an item and out | `review keys: items` › into an item and out; › right and left do nothing on a review with no list |
| Enter or n opens the marked paragraph's note | Opening a note | `review keys: notes` › opening a note |
| Mod+Enter saves the note | Saving a note | › saving a note (the stand-in's log, no draft after the reload) |
| Escape keeps the note as a draft through a reload | A draft through a reload | › a draft through a reload |
| y, b and d answer the round, and Mod+Enter sends the notes | Each answer by its key; A page with no answers | `review keys: answers` › each answer by its key; › a page with no answers; › Mod+Enter sends the notes |
| Escape cancels a wait | Cancelling a waiting accept | › cancelling a waiting accept |
| ? shows every key | The key sheet | `review keys: sheet` › the key sheet |

### act-look: met

`src/acts.css` starts with `@import './tokens.css';` and draws each part
from the attributes in design decision 2. `lintStylesheet` finds no
literal in the file. `tests/browser/look.test.ts` proves each scenario
that Chromium draws.

| Requirement | Scenarios | Proved by |
|---|---|---|
| acts.css draws each act's parts from the markup a page writes | The walked paragraph is marked; A closed note with words shows as a draft | `act look` › both |
| The wait shows its lines in one order | A waiting accept; A failed accept | `act look` › both (the boxes' order, Cancel beside the time left, the monospace face, a smaller size) |
| acts.css reads only the family's tokens | The stylesheet as written; A literal in a stylesheet | `acts.css as written` › the stylesheet as written; `stylesheet lint` › the three cases (snapshots name the line and what was found) |
| acts.css brings the tokens it reads | A page that links acts.css alone | `act look` › a page that links acts.css alone |
| tokens.css holds the tokens alone | No import in the tokens; A family site keeps its faces | `acts.css as written` › no import in the tokens; `faces` › the demo's plain page for boomdrive |
| Each act reads in both themes | The wait in each theme | `act look` › the wait in each theme |

### act-browser-tests: met

`src/act-tests.js` imports nothing. It gives `note`, `send`, `accept`,
`sendBack`, `drop` and `cursor`, and `tests` gives each of them by its
name in `acts.json`.

| Requirement | Scenarios | Proved by |
|---|---|---|
| One test for each act, for any suite | The tests the file gives | `act tests: send and cursor` › the tests the file gives |
| A test passes or names what departs | A label that departs; A wait with a line missing | `act tests: note` › a label that departs; `act tests: answers` › a wait with a line missing (inline snapshots of each message) |
| The note's test proves the whole note | The note on the reference review | `act tests: note` › the note on the reference review, and on the reference list |
| Each answer's test proves its wait and its end | A cancelled accept; A send back that times out | `act tests: answers` › both, and a drop with a key that signs with no touch |
| The send's and the cursor's tests | The send and the cursor on the reference review | `act tests: send and cursor` › the send and the cursor on the reference review |
| site-theme's suite runs each act's test | The browser check | `bun run browser`, the last step of `check`: 32 pass |

### theme-packages: met

| Requirement | Scenarios | Proved by |
|---|---|---|
| The npm package exports each act file | Each export resolves by the package's name; The npm package's files | `packages` › each export, and the npm package's files (`bun pm pack --dry-run` lists no `.rs` file) |
| The crate gives the same files' bytes | Each file as the tree holds it; Each import resolves among the crate's files | `src/lib.rs` › `each_file_as_the_tree_holds_it`, `each_import_resolves_among_the_crates_files` |
| The crate packs whole | The packed crate | `src/lib.rs` › `the_packed_crate`, and `cargo package` building the packed copy |
| The crate names no version and depends on no crate | The manifest | `src/lib.rs` › `the_manifest` |
| The crate's check is in the gate | The gate runs the crate's check | `packages` › the gate runs the crate's check; `check` chains each step with `&&` |

"The packed crate" names Cargo's own records, `Cargo.toml.orig`,
`Cargo.lock` and `.cargo_vcs_info.json`, as the only other files that
the list holds. `cargo package --list` lists 13 files. `the_packed_crate`
removes these three records from the list, then compares the remainder
with the five files that `FILES` gives under `src/` and with `src/lib.rs`,
`Cargo.toml`, `README.md`, `LICENSE-MIT` and `LICENSE-APACHE`. The test
proves the scenario as written. "The five files" is the spec's own name
for the files that the crate gives ("Each file as the tree holds it"),
and the requirement packs "every file that it gives".
