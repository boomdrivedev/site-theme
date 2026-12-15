# Verify: site-theme-holds-each-acts-look-words-keys-and-browser-test

Verified on `change/site-theme-holds-each-acts-look-words-keys-and-browser-test`
at `cf79ff1`, against `bolt/site-theme-gives-each-act-its-look` at `dd0b3d9`.

**Verdict: not archived.** The checks pass, every task is done and the
change validates, but one scenario of `specs/theme-packages`, "The packed
crate", is not met as it is written. Its test proves a weaker claim.
The change goes back to its apply stage.

## The checks

`sluice exec bolt/site-theme-gives-each-act-its-look`, run once: **passed**,
1 task, recorded for `cf79ff1`. The task ran `bun run check`:

| Script | Outcome |
|---|---|
| `licenses` | each of 282 packages leaves the theme free to be MIT OR Apache-2.0 |
| `specs` | no items found to validate (`openspec/specs` is empty) |
| `changes` | 1 open change, valid under `--strict` and archiving to specs that pass it |
| `test` | 60 pass, 0 fail, across 4 files |
| `crate` | 4 tests pass; `cargo package` packed 13 files and built the packed copy |
| `demo:build` | 15 pages built |
| `browser` | 32 pass, 0 fail, across 5 files |

## OpenSpec

- `openspec instructions apply --change site-theme-holds-each-acts-look-words-keys-and-browser-test --json`:
  `state` is `all_done`. All 20 tasks, 1.1 to 7.3, are done.
- `openspec validate site-theme-holds-each-acts-look-words-keys-and-browser-test --strict`:
  `Change 'site-theme-holds-each-acts-look-words-keys-and-browser-test' is valid`.

Both ran in the devenv shell, as the repository runs every tool.

## Each requirement against the work

### act-words-and-keys: met

`src/acts.json` holds each entry as written. `scripts/acts.test.ts`
proves each entry with `toEqual`, so a field that is not in a
requirement fails. `validateActs` names the entries and the key or
placeholder in each case of the table (snapshots), and finds no failure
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
| Every key is the browser's name and taken once | A key with another name; Two entries on one key; The file as written | `acts.json validates` › Return, a drop on y, the file as written |
| Words hold only the placeholders a page fills | An unknown placeholder | `acts.json validates` › {paragraph} |

### review-keys: met

`src/review.js` imports `./acts.json` and builds its key map from that
file alone. It ignores a key held with Alt, and it names a key held with
Command or Control as `Mod+<key>`, so only `Mod+Enter` matches. It takes
no key in a text field except the save key and the close key of a note's
box. `tests/browser/review.test.ts` runs each scenario on the reference
review that `serve.ts` serves as a tool would.

| Requirement | Scenario | Proved by |
|---|---|---|
| The script runs as served, with the keys of acts.json | A key changed in acts.json | `review keys: answers` › a key changed in acts.json (`serveActs`, accept on `a`) |
| Keys are taken only outside a text field | A letter typed in a note's box | `review keys: notes` › a letter typed in a note's box |
| Up and down walk the paragraphs | Walking down and back; At the last paragraph | `review keys: paragraphs` › both, with the scroll into view checked at 480×220 |
| Right and left step into an item and out to its list | Into an item and out | `review keys: items` › into an item and out |
| Enter or n opens the marked paragraph's note | Opening a note | `review keys: notes` › opening a note |
| Mod+Enter saves the note | Saving a note | › saving a note (the stand-in's log, no draft after the reload) |
| Escape keeps the note as a draft through a reload | A draft through a reload | › a draft through a reload |
| y, b and d answer the round, and Mod+Enter sends the notes | Each answer by its key; A page with no answers | `review keys: answers` › each answer by its key; › a page with no answers; › Mod+Enter sends the notes |
| Escape cancels a wait | Cancelling a waiting accept | › cancelling a waiting accept |
| ? shows every key | The key sheet | `review keys: sheet` › the key sheet |

### act-look: met

`src/acts.css` opens with `@import './tokens.css';` and draws each part
from the attributes in design decision 2. `lintStylesheet` finds no
literal in the file. The lint passes `transparent` and `currentColor`.
These are CSS keywords, not named colours, and design decision 3 lists
only hex, `rgb()`, `hsl()` and named colours. `tests/browser/look.test.ts`
proves each scenario that is drawn in Chromium.

| Requirement | Scenarios | Proved by |
|---|---|---|
| acts.css draws each act's parts from the markup a page writes | The walked paragraph is marked; A closed note with words shows as a draft | `act look` › both |
| The wait shows its lines in one order | A waiting accept; A failed accept | `act look` › both (the boxes' order, the monospace face, a smaller size) |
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

### theme-packages: not met, one scenario

| Requirement | Scenarios | Outcome |
|---|---|---|
| The npm package exports each act file | Each export resolves by the package's name; The npm package's files | met: `packages` › each export, and the npm package's files (`bun pm pack --dry-run` lists no `.rs` file) |
| The crate gives the same files' bytes | Each file as the tree holds it; Each import resolves among the crate's files | met: `src/lib.rs` tests `each_file_as_the_tree_holds_it`, `each_import_resolves_among_the_crates_files` |
| The crate packs whole | The packed crate | **not met as written**, see below |
| The crate names no version and depends on no crate | The manifest | met: `the_manifest` |
| The crate's check is in the gate | The gate runs the crate's check | met: `packages` › the gate runs the crate's check; `check` chains each step with `&&` |

## Finding: "The packed crate" says nothing else, and Cargo packs three files more

The scenario reads: "Cargo's list of the package holds the five files,
`src/lib.rs`, `Cargo.toml`, `README.md`, `LICENSE-MIT` and
`LICENSE-APACHE` and nothing else". Its requirement reads: "It SHALL hold
no other file of the theme but its manifest, its source, the README and
the two licences."

`cargo package --list --locked --allow-dirty` lists 13 files: those ten,
then `Cargo.toml.orig`, `Cargo.lock` and `.cargo_vcs_info.json`. Cargo
writes these three files into every package, and the `include` list
cannot leave them out. `Cargo.lock` is also a file of the theme's tree,
committed for `--locked` (design decision 7).

The test `the_packed_crate` in `src/lib.rs` removes these three names
from the list before it compares the list. So the check proves "nothing
else but Cargo's own records", and not the scenario as written. As
written, the scenario cannot hold for any crate that Cargo packs. If the
change archives with it, `openspec/specs/theme-packages` will state
something false about the packed crate. The config rule "each scenario
is one a check in bun run check proves" is also broken for this
scenario.

The fix is the apply stage's to make. Amend the requirement and the
scenario in `specs/theme-packages/spec.md`: name Cargo's own records,
`Cargo.toml.orig`, `Cargo.lock` and `.cargo_vcs_info.json`, as the
only other files that the list holds. Then run `bun run changes`. The
test already proves that wording.
