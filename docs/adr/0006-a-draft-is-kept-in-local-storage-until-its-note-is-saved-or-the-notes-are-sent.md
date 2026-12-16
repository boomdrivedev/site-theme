---
number: 6
title: A draft is kept in local storage until its note is saved or the notes are sent
status: proposed
date: 2026-12-15
decision-makers:
- the code stage of the fix site-theme-gives-each-act-its-look--a-notes-draft-survives-closing-the-tab
---

# A draft is kept in local storage until its note is saved or the notes are sent

Status: proposed, until the user has seen it as a record. The brief of
the fix gave the store, the key and when a draft goes: the browser's
local storage, keyed by the page and the paragraph, removed once the
note is saved or the notes are sent. How the page tells `review.js` that
the notes are sent is the code stage's own choice. It is cheap to
change: one attribute that a page writes and one test.

Deciders: the code stage of the fix
`site-theme-gives-each-act-its-look--a-notes-draft-survives-closing-the-tab`.

Sources: `no-page-loses-what-a-person-has-typed`; the brief of the fix;
the README's parts table, where a note's form takes
`data-ap-state="saved"` or `"failed"` once the page saves it.

## Context and problem statement

`review.js` kept a closed note's words as a draft in the tab's session
storage. A reload kept the draft, but closing the tab lost it, so a page
lost what a person had typed. Local storage outlives the tab, so the
draft must also go once it is of no use. A saved note already tells the
script by `data-ap-state="saved"` on its form. The send of the notes
had no such mark: `review.js` clicks the page's
`<button data-ap-act="send">`, and the page sends the notes by its own
handler, which can fail.

## Considered options

1. The page marks its send control `data-ap-state="sent"` once the notes
   are sent, or `"failed"` where they are not, as it marks a note's
   form. `review.js` drops each draft of the page on `sent`, and keeps
   each one on `failed`. A page drawn with its send control already
   marked `sent`, such as the page that a plain POST answers with, keeps
   no draft.
2. `review.js` drops each draft when it clicks the send control.
3. `review.js` drops every key under `ap-draft:<path>:` in local storage
   on a send, not only the drafts of the paragraphs the page shows.

## Decision outcome

Option 1. A draft goes once the page knows the notes are sent, in the
same way that a note's draft goes once the page knows the note is saved.
A send that fails keeps every draft, so no words are lost.

Option 2 loses the drafts of a send that fails, which breaks
`no-page-loses-what-a-person-has-typed`. It also misses a send by the
mouse or by a page's own script.

Option 3 removes the drafts of every paragraph, also those that the
page no longer shows. But a path that holds a colon can start another
page's prefix, so the script could remove another page's drafts. A
draft of a paragraph that the page does not show is never put back, so
option 1 drops each draft that a person can see.

The reference review marks its send control `sent` or `failed` 50 ms
after the click, as it marks a note's form saved.
`tests/browser/review.test.ts` proves a draft through closing the tab,
that sending the notes drops each draft, and that a send that fails
keeps it.
