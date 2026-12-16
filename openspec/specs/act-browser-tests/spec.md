# act-browser-tests Specification

## Purpose
`act-tests.js` holds one browser test for each act, which each page's own
suite runs against that page, so that every page proves the act's look,
words and keys from one source
(`what-a-person-does-on-a-page-is-proved-in-a-browser`).

## Requirements

### Requirement: One test for each act, for any suite

`act-tests.js` SHALL give one test for each act of `acts.json`, and one
for the cursor's keys with the key sheet. Each SHALL be an async function
that takes a Playwright page, loaded by the caller at a review, and its
options. It SHALL import nothing, so a suite of any runner calls it.

#### Scenario: The tests the file gives

- **WHEN** the browser check imports `act-tests.js`
- **THEN** it gives a function for `note`, `send`, `accept`, `send-back`, `drop` and the cursor, and the file imports no module

### Requirement: A test passes or names what departs

An act's test SHALL resolve when the page keeps the act's design, and
SHALL throw an error naming the act, the step and what it found where
the page departs. It SHALL read each word and key from the `acts.json`
that its caller hands it, taken from the same package as the page's.

#### Scenario: A label that departs

- **WHEN** the note's test runs against the reference review drawn with the note labelled "Comment on ¶2"
- **THEN** it throws, naming `note`, the step that opens the note, "Your note on ¶2" and "Comment on ¶2"

#### Scenario: A wait with a line missing

- **WHEN** the accept's test runs against the reference review whose wait shows no key's name
- **THEN** it throws, naming `accept`, the wait, and the missing line

### Requirement: The note's test proves the whole note

The note's test SHALL prove that the cursor's key opens the note under
the marked paragraph with its label and the focus in its box, that
Escape keeps the words as a draft through a reload, and that `Mod+Enter`
submits the words and puts the cursor back on the paragraph.

#### Scenario: The note on the reference review

- **WHEN** the note's test runs against the reference review
- **THEN** it resolves, having opened, drafted, reloaded and saved a note

### Requirement: Each answer's test proves its wait and its end

The test of `accept`, `send-back` and `drop` SHALL take the kind and the
name of the key that the page will ask for, and how the act ends: by
Cancel, or by a failure whose cause and program words it names. It SHALL
prove the act's key starts the wait, the wait's lines, and the end.

#### Scenario: A cancelled accept

- **WHEN** the accept's test runs against the reference review with a security key named "YubiKey 5C on your keyring · security key", ending by Cancel
- **THEN** it resolves, having seen the wait's lines in order, cancelled it with Escape, and found the page's other forms as they were

#### Scenario: A send back that times out

- **WHEN** the send back's test runs against the reference review with a passkey, ending in the failure `timeout` with the program's words "operation timed out"
- **THEN** it resolves, having seen "The signature timed out.", the next step, and "operation timed out" under them

### Requirement: The send's and the cursor's tests

The send's test SHALL prove that `Mod+Enter` outside a text field
activates the page's control for sending the notes. The cursor's test
SHALL prove the moves among the paragraphs, and among the items where
the page has a list, and that `?` shows each key with its label.

#### Scenario: The send and the cursor on the reference review

- **WHEN** the send's test and the cursor's test run against the reference review, and the cursor's test against the reference list
- **THEN** each resolves

### Requirement: site-theme's suite runs each act's test

`bun run browser`, in `bun run check`, SHALL serve the reference review
and list with the theme's files side by side, as a tool serves them, and
run each act's test against them in the Chromium that devenv.nix pins.

#### Scenario: The browser check

- **WHEN** `bun run browser` runs in the devenv shell
- **THEN** each act's test passes against the reference page, and each test of a departing page throws as its scenario says
