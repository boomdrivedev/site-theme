---
number: 3
title: The key sheet and the act tests read attributes, not key glyphs
status: proposed
date: 2026-12-15
decision-makers:
- the apply stage of the change site-theme-holds-each-acts-look-words-keys-and-browser-test
---

# The key sheet and the act tests read attributes, not key glyphs

Status: proposed, until the user has seen it as a record. The choices
are the apply stage's own. The change's design left these details open,
and each is cheap to change: a selector in `act-tests.js` and the
markup that `review.js` draws.

Deciders: the apply stage of the change
`site-theme-holds-each-acts-look-words-keys-and-browser-test`.

Sources: the change's design, decisions 2 and 5;
`one-cursor-walks-a-review-by-keys-on-every-page@a328582c94ac`;
`what-a-person-does-on-a-page-is-proved-in-a-browser@55d3c88face1`.

## Context and problem statement

`act-tests.js` proves an act on every page that offers it: a tool's
page drawn in HTML with `review.js`, and the cloud's React. So the
markup that a test reads is a contract that each page keeps. Design
decision 2 gives the markup of each part, but it leaves two details
open. The first is how the key sheet, `<dialog data-ap-keys>`, gives
each key with its label. The second is what a test checks in the
`<kbd>` of a control, whose glyph (`esc`, `↵`, `⌘↵` or `ctrl ↵`) can
change with the system and the page.

## Considered options

1. The sheet is a `<dl>` with one `<div>` for each row. The row's
   `<dt>` holds a `<kbd data-ap-key="<key>">` for each key, with the
   key named as in `acts.json`, and its `<dd>` holds the label. A test
   finds a key by `data-ap-key`. In a control, it finds the control's
   label and that the control holds a `<kbd>`, but not the glyph of the
   `<kbd>`.
2. The sheet and the controls show the glyph alone, and the tests
   compare each glyph with a table of glyphs that `act-tests.js` holds.
3. `acts.json` holds the glyph of each key beside its name.

## Decision outcome

Option 1. A test reads what a key is, and not how a page draws it. A
Mac page and a Linux page, or the cloud and a tool, can then draw
`Mod+Enter` in different forms and pass the same test.

Option 2 writes the key glyphs a second time, in the tests. A page
whose glyphs differ would fail although it takes the same keys.
Option 3 changes the shape of `acts.json` from the shape of design
decision 1, and the spec holds the note's entry to "no other field".

The README gives the sheet's markup beside the parts table. In the same
way, the answers' tests take the key as `{ kind, name, touch }`.
`touch: false` expects the line "This key signs with no touch.", and
a key with a touch must not show that line.
