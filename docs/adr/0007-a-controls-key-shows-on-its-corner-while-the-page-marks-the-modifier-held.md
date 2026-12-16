---
number: 7
title: A control's key shows on its corner while the page marks the modifier held
status: proposed
date: 2026-12-15
decision-makers:
- the code stage of the fix site-theme-gives-each-act-its-look--each-key-shows-only-while-the-modifier-is-held
---

# A control's key shows on its corner while the page marks the modifier held

Status: proposed, until the user has seen it as a record. The rule is
the user's, from their design system on 2026-12-07: "Keyboard shortcuts.
They're no longer printed on the buttons." The brief of the fix gave
what the theme does: each control's `<kbd>` is hidden until ⌘ or Ctrl
is held, `review.js` sets a state on the page while the modifier is
down, each control has the tooltip "Accept · y", and `act-tests.js`
checks the tooltip, the key sheet and the `<kbd>` shown only while the
modifier is held. The details below are the code stage's own choices.
Each is cheap to change: an attribute, a selector and a few lines of
`acts.css`.

Deciders: the code stage of the fix
`site-theme-gives-each-act-its-look--each-key-shows-only-while-the-modifier-is-held`.

Sources:
`walk-the-rail-from-the-drawer-by-keys-and-swipes-and-act-through-one-palette@610df536c97f`,
decision outcome 6: "its control's tooltip names it, as "yes · y"; the
key sheet, which ? opens and the foot of the rail links, lists every
key; and while the member holds ⌘, or Ctrl, every control shows its key
as a small badge on its corner, gone when they let go. No key shows at
rest";
`every-move-has-a-key-shown-on-its-control@7f3b1810a8d5`;
`one-cursor-walks-a-review-by-keys-on-every-page@a328582c94ac`;
[0003](0003-the-key-sheet-and-the-act-tests-read-attributes-not-key-glyphs.md),
where a test reads what a key is, not how a page draws it.

## Context and problem statement

`acts.css` drew each control's `<kbd>` at all times, so every answer,
the send, a note's save and a wait's Cancel carried its key at rest.
The rule moves the key off the control at rest, into its tooltip, onto
the key sheet, and onto the control while the person holds ⌘ or Ctrl.
The brief leaves open where the state lives, who writes the tooltip,
how the key shows while it is held, which keys count as the modifier,
and how a test reads the tooltip without a table of key glyphs.

## Considered options

For each detail, the option taken first:

1. **The state.** `review.js` writes `data-ap-mod` on `<html>` while ⌘
   or Ctrl is held; or it writes the mark on the review,
   `[data-ap-review]`.
2. **The tooltip.** `review.js` writes a `title` on each control in the
   review, its label from `acts.json` and its key as the control's
   `<kbd>` names it, and keeps a `title` the page writes; or each page
   writes the tooltip itself.
3. **The key while held.** The `<kbd>` shows as a badge across the
   control's top end corner, placed over the control; or it shows in the
   control's line, as it did at rest before.
4. **The modifier.** Either ⌘ or Ctrl, on any system, as `review.js`
   already reads `Mod+`, and the mark goes once both are let go or the
   page loses the focus; or ⌘ alone on a Mac and Ctrl alone elsewhere.
5. **The test.** The tooltip must read `<label> · <key>`, its key as the
   control's own `<kbd>` names it; the test holds `ControlOrMeta`, as it
   presses `Mod+`; and it finds the key's row on the sheet by
   `data-ap-key` and its label. Or the test compares the tooltip with a
   table of glyphs of its own.

## Decision outcome

The first option of each.

1. The modifier is the page's state, not the review's, and `acts.css`
   draws the controls of the acts wherever a page puts them. A mark on
   `<html>` reaches each of them.
2. A tool's page then needs no code of its own for the tooltip, and the
   words come from `acts.json`. A key changed there changes the tooltip
   with no change to the page. The cloud's React, which draws its
   controls itself, writes the same `title`. A page's own `title` is
   kept, so the act's test finds a page that departs.
3. The rule names a badge on the corner. A key put back in the
   control's line widens the control, so the answers move each time the
   person holds the modifier. Over the corner, the badge moves nothing.
4. `Mod+` already means Command or Control in `acts.json` and
   `review.js`. A window that loses the focus gets no key up, so the
   mark would otherwise stay on until the next key.
5. A tooltip compared with the control's own `<kbd>` proves that the two
   name one key, as 0003 has the tests read attributes, not glyphs. A
   Mac page and a Linux page pass the same test.

`tests/browser/look.test.ts` proves the key hidden at rest, shown on the
corner with no control moved, and the sheet's keys shown at all times.
`tests/browser/review.test.ts` proves each tooltip, a page's own
tooltip kept, and the mark while Control or Meta is held.
`tests/browser/act-tests.test.ts` proves each act's test against the
reference review, and that a tooltip of the page's own, a key shown at
rest and a key that never shows each make it throw.
