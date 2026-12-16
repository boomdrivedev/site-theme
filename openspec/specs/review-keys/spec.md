# review-keys Specification

## Purpose
`review.js` walks a review by keys on a page that a tool draws in HTML:
one cursor among the paragraphs and items, a note opened, saved or kept
as a draft, and each answer of the round, with no mouse and nothing typed
lost (`one-cursor-walks-a-review-by-keys-on-every-page`).

## Requirements

### Requirement: The script runs as served, with the keys of acts.json

`review.js` SHALL be an ES module that a page loads as the file is, with
no build step, and SHALL read every key it takes from the `acts.json`
served beside it. A key that `acts.json` changes SHALL change the key
that the script takes, with no change to the script.

#### Scenario: A key changed in acts.json

- **WHEN** the browser check serves the reference review with an `acts.json` whose accept key is `a`
- **THEN** `a` activates the review's accept, and `y` does nothing

### Requirement: Keys are taken only outside a text field

The script SHALL take a review's keys only while the focus is outside a
text field, and SHALL take no key held with Alt, or with Command or
Control but for `Mod+Enter`.

#### Scenario: A letter typed in a note's box

- **WHEN** a note's box is open on the reference review and the person types "jky"
- **THEN** the box holds "jky", the cursor has not moved, and no answer was activated

### Requirement: Up and down walk the paragraphs

The cursor SHALL start on the review's first paragraph. Down or `j`
SHALL move it to the next paragraph, and up or `k` to the one before; at
either end it SHALL stay. The marked paragraph SHALL carry
`aria-current="true"` and SHALL be scrolled into view.

#### Scenario: Walking down and back

- **WHEN** the reference review loads and the person presses ArrowDown, `j`, then `k`
- **THEN** the cursor marks paragraph 1, then 2, then 3, then 2, and one paragraph alone is marked each time

#### Scenario: At the last paragraph

- **WHEN** the cursor is on the review's last paragraph and the person presses ArrowDown
- **THEN** the cursor stays on the last paragraph

### Requirement: Right and left step into an item and out to its list

On a page with a list of items, the cursor SHALL start on the first
item, where up and down walk the items. Right or `l` SHALL step into the
marked item, onto its first paragraph, and left or `h` SHALL step out to
the list, onto that item. On a page with no list they SHALL do nothing.

#### Scenario: Into an item and out

- **WHEN** the reference list of two items loads and the person presses ArrowDown, `l`, `j`, then `h`
- **THEN** the cursor marks the second item, then its first paragraph, then its second paragraph, then the second item again

### Requirement: Enter or n opens the marked paragraph's note

Enter or `n` SHALL open the note under the marked paragraph and put the
focus in its box, ready to type or to take a dictation program's words.
A note SHALL be on the whole paragraph; the script selects no words
(`a-note-on-the-page-is-on-a-whole-paragraph`).

#### Scenario: Opening a note

- **WHEN** the cursor is on paragraph 2 and the person presses `n`
- **THEN** the note under paragraph 2 is open, labelled "Your note on ¶2", and its box has the focus

### Requirement: Mod+Enter saves the note

In a note's box, Command-Return or Control-Return SHALL submit the
note's form to the page and put the cursor back on its paragraph, with
the focus there. A saved note SHALL leave no draft behind.

#### Scenario: Saving a note

- **WHEN** a note's box holds "Say which key" and the person presses Control+Enter
- **THEN** the page has the note's form submitted with "Say which key", the box is closed, the cursor and the focus are on its paragraph, and a reload shows no draft for it

### Requirement: Escape keeps the note as a draft through a reload and closing the tab

In a note's box, Escape SHALL close the box, keep its words on its
paragraph as a draft and put the cursor back there. The script SHALL keep
the draft in the browser's local storage, keyed by the page's path and
the paragraph, so a reload and a tab closed and opened again keep it, and
Enter SHALL open it again with its words
(`no-page-loses-what-a-person-has-typed`).

#### Scenario: A draft through a reload

- **WHEN** the person types "Too long" in paragraph 3's note, presses Escape, reloads the page, marks paragraph 3 and presses Enter
- **THEN** paragraph 3 showed a draft after the Escape and after the reload, and its box opens holding "Too long"

#### Scenario: A draft through closing the tab

- **WHEN** the person types "Too long" in paragraph 3's note, presses Escape, closes the tab, opens the page again in a new tab, marks paragraph 3, presses Enter, then Control+Enter
- **THEN** paragraph 3 showed a draft in the new tab, its box opened holding "Too long", and once the page marked the note saved no draft is kept, in the tab or in a tab opened after it

### Requirement: Sending the notes drops each draft

Once the page marks its control for sending the notes
`data-ap-state="sent"`, the script SHALL remove the draft of each of the
page's paragraphs, its mark and what the browser keeps of it, and a page
drawn with that control already marked sent SHALL keep none. A send the
page marks `failed` SHALL keep each draft.

#### Scenario: Sending the notes drops each draft

- **WHEN** the person keeps drafts on paragraphs 2 and 3, presses Control+Enter outside a text field, and the page marks its send control sent
- **THEN** neither paragraph shows a draft, the browser keeps none, and a tab opened after it shows none

#### Scenario: A send that fails keeps each draft

- **WHEN** the person keeps a draft on paragraph 3, presses Control+Enter outside a text field, and the page marks its send control failed
- **THEN** paragraph 3 still shows its draft, and a tab opened after it shows it too

### Requirement: y, b and d answer the round, and Mod+Enter sends the notes

Outside a text field, `y`, `b` and `d` SHALL activate the page's control
for accept, send back and drop, and `Mod+Enter` its control for sending
the notes. The page's control does the act. A key whose act has no
control on the page SHALL do nothing.

#### Scenario: Each answer by its key

- **WHEN** the person presses `y`, then Escape, then `b`, then Escape, then `d` on the reference review
- **THEN** the page's accept, send back and drop controls were each activated once, in that order

#### Scenario: A page with no answers

- **WHEN** the person presses `y` on the reference review drawn with no answer controls
- **THEN** nothing is activated and the page is as it was

### Requirement: Escape cancels a wait

While a wait for a key shows, Escape outside a text field SHALL activate
the wait's Cancel.

#### Scenario: Cancelling a waiting accept

- **WHEN** the reference review's accept waits and the person presses Escape
- **THEN** the wait's Cancel was activated, and the wait is gone

### Requirement: Each control names its key, and the page marks ⌘ or Ctrl held

The script SHALL give each control of an act with no tooltip of the
page's own the tooltip "<label> · <key>", its label from `acts.json` and
its key as its `<kbd>` names it, as "Accept · y". While the person holds
⌘ or Ctrl, it SHALL mark the page's root `data-ap-mod`, and SHALL remove
the mark once they let go or the page loses the focus
(`every-move-has-a-key-shown-on-its-control`).

#### Scenario: Each control's tooltip

- **WHEN** the reference review loads, and its accept waits
- **THEN** its answers read "Accept · y", "Send back · b" and "Drop · d", its send "Send notes" and each note's save "Save" with Mod+Enter as their `<kbd>` names it, and its Cancel "Cancel · esc"

#### Scenario: A tooltip the page writes

- **WHEN** the reference review is drawn with its accept's own tooltip, "Accept (y)"
- **THEN** the accept's tooltip reads "Accept (y)"

#### Scenario: ⌘ or Ctrl held

- **WHEN** the person holds Control and lets it go, holds Meta and lets it go, then holds Control in a note's box, and then the page loses the focus
- **THEN** the page's root has `data-ap-mod` while each is held and not once it is let go or the focus is lost, the box keeps its words, and no act is activated

### Requirement: ? shows every key

`?` SHALL show a sheet of every key that the review takes, each with its
label from `acts.json`: the cursor's keys and each act's. Escape SHALL
close the sheet and leave the cursor where it was.

#### Scenario: The key sheet

- **WHEN** the person presses `?` on the reference review, then Escape
- **THEN** the sheet listed every key of `cursor` and every act's `key` with its label, then closed, and the cursor is on the paragraph it marked before
