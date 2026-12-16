# act-look Specification

## Purpose
`acts.css` draws the parts of each act from the family's tokens alone, so
that an act looks the same on a site that builds the package and on a
page that a tool serves from the crate, in both themes.

## Requirements

### Requirement: acts.css draws each act's parts from the markup a page writes

`acts.css` SHALL draw each part of an act from the data attributes that
a page writes, as the README gives them: the walked paragraph, the note
with its label, box and draft, the round's answers, the wait for a key,
a refusal and the key sheet. A page SHALL need no class and no style of
its own to draw an act.

#### Scenario: The walked paragraph is marked

- **WHEN** the browser check opens the reference review and the cursor marks its second paragraph
- **THEN** that paragraph's mark is drawn in the page's accent, and no other paragraph has one

#### Scenario: A closed note with words shows as a draft

- **WHEN** a note's box is closed with words in it on the reference review
- **THEN** its paragraph shows the draft's mark, and the box is hidden

### Requirement: The wait shows its lines in one order

The wait for a key SHALL show, at the act and nowhere else on the page,
what to do, the key's name, then the time left with Cancel and its key.
Once the wait fails, it SHALL show why, then what to do next, then the
program's own words under them in the monospace face, smaller than the
person's words.

#### Scenario: A waiting accept

- **WHEN** the reference review's accept waits on a security key
- **THEN** its place shows, top to bottom, "Touch your security key to accept.", the key's name, and the time left beside Cancel, whose "esc" shows while Control is held

#### Scenario: A failed accept

- **WHEN** the reference review's accept fails with `timeout`
- **THEN** its place shows "The signature timed out.", then "Try again, then touch your key when it blinks.", then the program's words in the monospace face at a smaller size

### Requirement: A control's key shows only while ⌘ or Ctrl is held

`acts.css` SHALL hide the `<kbd>` of each control of an act, each
answer, the send, a note's save and a wait's Cancel, while the page's
root has no `data-ap-mod`, and SHALL show it while the root has it, as a
badge on the control's corner that moves no control. The key sheet SHALL
show its keys at all times (`every-move-has-a-key-shown-on-its-control`).

#### Scenario: A control's key at rest and while ⌘ or Ctrl is held

- **WHEN** a note is open on the reference review, and the person holds Control, then lets it go, then opens the key sheet
- **THEN** no control shows its key at first; while Control is held each shows it across its top end corner, and no control has moved; once it is let go none shows it; and the sheet shows each of its keys

### Requirement: acts.css reads only the family's tokens

`acts.css` SHALL write no literal colour, no length but 0 and no font
family. Each colour, length and face SHALL be a `var(--ap-…)` that
`tokens.css` defines (`style-comes-from-one-set-of-tokens`).

#### Scenario: The stylesheet as written

- **WHEN** the acts check reads `acts.css` and `tokens.css`
- **THEN** it finds no literal colour, no length but 0, no font family, and no `--ap-` token that `tokens.css` does not define

#### Scenario: A literal in a stylesheet

- **WHEN** the acts check reads a stylesheet with `color: #fff`, one with `padding: 12px`, and one with `gap: var(--ap-nope)`
- **THEN** it fails each, naming the line and what it found

### Requirement: acts.css brings the tokens it reads

`acts.css` SHALL import `tokens.css` by its relative path, so one link
to `acts.css` draws the acts on a site that builds the package and on a
page that serves the files side by side.

#### Scenario: A page that links acts.css alone

- **WHEN** the reference review links `acts.css` and no other stylesheet
- **THEN** the page's background is `--ap-bg` of its theme, and its accept's wait reads in the family's ink

### Requirement: tokens.css holds the tokens alone

`tokens.css` SHALL hold the `--ap-*` tokens and no import, among them a
scale of space and of text size that `acts.css` reads. The font imports
SHALL be `fonts.css`'s, which `base.css`, `starlight.css`,
`FamilyBar.astro` and `Family.astro` each import beside `tokens.css`.

#### Scenario: No import in the tokens

- **WHEN** the acts check reads `tokens.css`
- **THEN** it finds no `@import`, and it finds the space and text size tokens that `acts.css` reads

#### Scenario: A family site keeps its faces

- **WHEN** the browser check opens the demo's plain page for boomdrive, built from `base.css`, the bar and the diagram
- **THEN** the page has loaded Space Grotesk, IBM Plex Sans and IBM Plex Mono

### Requirement: Each act reads in both themes

Each part of an act SHALL take its colours from the theme that the page
sets, dark on `:root` and light under `:root[data-theme='light']`, as
the rest of the theme does.

#### Scenario: The wait in each theme

- **WHEN** the browser check opens the reference review's waiting accept in the dark theme, then in the light theme
- **THEN** the wait's first line is drawn in `--ap-fg` of each theme, and the two colours differ
