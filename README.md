# @agentplot/site-theme

The look the Boomdrive family's sites share: one type scale and layout, a
family bar across the top, a family footer, the one list of the family, and
the family diagram. Each site keeps its own accent: sluice its green,
Boomdrive its brass.

| Member | Place | Status | Accent, light / dark |
|---|---|---|---|
| Boomdrive | umbrella | in use | `#7d6110` / `#c9a227` |
| headwater | notice | in use | `#a8442a` / `#ef8a6a` |
| eddy | notice | designed, not built | `#6b4fd8` / `#a68cff` |
| millpond | inbox | in use | `#2160b0` / `#6ea8fe` |
| boom | claims | in use | `#7e3fb8` / `#c491ee` |
| Rollway | plan | designed, not built | `#a3358f` / `#e486d2` |
| flume | launch | in use | `#2f6e7a` / `#7fb8c4` |
| sluice | land | in use | `#1f8a4c` / `#45c27a` |
| timber | deliver | in use | `#1d7368` / `#3cc4ad` |

Every accent meets 4.5:1 against its theme's page, except sluice's light
green, which is sluice's own (4.05:1).

Each member links its own site: Boomdrive's at `boomdrive.dev`, timber's
at `timber.dev`, and each other tool's at its own name under
`boomdrive.dev`, as `flume.boomdrive.dev`.

A member with no site, as Rollway has none yet, leaves `site` out of the
list. The bar and the footer show its name in the type, ink and dot of any
other, with no link: it takes no focus and does not change under the
pointer, and the footer gives it no "Site" link.

Beside the accent, three tokens show a state, the same on every site:

| Token | Means | Light / dark |
|---|---|---|
| `--ap-ok` | passed, landed | `#1f8a4c` / `#45c27a` |
| `--ap-warn` | needs a look: an advisory, a source that has not answered | `#8a5a00` / `#e9b44c` |
| `--ap-bad` | failed | `#c0392b` / `#f08a7e` |

## What it exports

| Export | What |
|---|---|
| `@agentplot/site-theme` | `family`, `member(id)`, `find(name)`, `hub`, `pairCss()`, and the `Member` types |
| `@agentplot/site-theme/tokens.css` | the `--ap-*` tokens: type, layout, ink and paper in both themes, `--ap-ok`, `--ap-warn` and `--ap-bad`, `--ap-accent`, and the scale of space and text that the acts read; imports nothing and styles no element |
| `@agentplot/site-theme/fonts.css` | the family's faces, Space Grotesk, IBM Plex Sans and IBM Plex Mono, from `@fontsource`; a site that imports `tokens.css` alone imports this beside it |
| `@agentplot/site-theme/base.css` | the tokens and the faces plus a page, headings and a column (`.ap-column`, `.ap-wide`), for a plain site with no stylesheet of its own |
| `@agentplot/site-theme/starlight.css` | the faces, and the tokens mapped onto Starlight's colours and type (its caution is `--ap-warn`), room for the bar in its header, and the mark's size |
| `@agentplot/site-theme/acts.json` | each act that a review offers, with its label, key, fields and words in each state, the wait's shared lines and the cursor's keys ([The acts](#the-acts)) |
| `@agentplot/site-theme/acts.css` | the look of each act, drawn from the markup a page writes and the tokens alone; it imports `tokens.css` itself ([The acts](#the-acts)) |
| `@agentplot/site-theme/review.js` | the keys of a review on a page that a tool draws in HTML, read from `acts.json` ([The acts](#the-acts)) |
| `@agentplot/site-theme/act-tests.js` | the browser test of each act, which a page's own suite runs against itself ([The acts](#the-acts)) |
| `@agentplot/site-theme/FamilyBar.astro` | the strip naming the family, the current member marked; it also sets `--ap-accent` from the list |
| `@agentplot/site-theme/FamilyFooter.astro` | each member with its line and status, and its site where it has one |
| `@agentplot/site-theme/Family.astro` | the animated diagram; `highlight` names the member drawn in its accent |
| `@agentplot/site-theme/starlight/Header.astro` | Starlight's header with the bar above it |
| `@agentplot/site-theme/starlight/Footer.astro` | Starlight's footer, then the family's |
| `@agentplot/site-theme/starlight/Banner.astro` | the status banner on every page while the tool is designed, not built |

`src/family.ts` is the one list: a member, its URLs and its accents are
named there and nowhere else. A new member is a new entry there.

## On a Starlight site

```js
// astro.config.mjs
starlight({
  title: 'sluice', // names the current member
  customCss: ['@agentplot/site-theme/starlight.css'],
  components: {
    Header: '@agentplot/site-theme/starlight/Header.astro',
    Footer: '@agentplot/site-theme/starlight/Footer.astro',
    Banner: '@agentplot/site-theme/starlight/Banner.astro',
  },
});
```

The bar, the footer and the banner find the current member from the site's
title, so they take no props here.

- **The mark.** Every family mark is drawn in sluice's frame, a 112 by 88
  view box, and `starlight.css` draws it `--ap-mark-height` (1.5rem) tall,
  `--ap-mark-gap` (0.75rem) from the title, at every width. A site sets no
  size of its own.
- **The status banner.** While the tool's status in `family.ts` is
  "designed, not built", every page, splash or not, opens with "<tool> is
  designed, not built.", in line with the page's text, and a page's own
  `banner` is not shown. Once the tool is in use the banner is gone, and a
  page's own `banner` shows as Starlight draws it. The accent comes from the list; a site that wants
Starlight's exact accent shades sets `--sl-color-accent-low`,
`--sl-color-accent` and `--sl-color-accent-high` in a stylesheet after the
theme's, as sluice's `brand.css` does today.

The diagram goes in any page:

```mdx
import Family from '@agentplot/site-theme/Family.astro';

<Family highlight="sluice" />
```

## On a plain Astro site

```astro
---
import '@agentplot/site-theme/tokens.css'; // or base.css alone, with no stylesheet of your own
import '@agentplot/site-theme/fonts.css';
import FamilyBar from '@agentplot/site-theme/FamilyBar.astro';
import FamilyFooter from '@agentplot/site-theme/FamilyFooter.astro';
import Family from '@agentplot/site-theme/Family.astro';
---
<html lang="en" data-theme="dark">
  <body>
    <FamilyBar current="boomdrive" />
    <main>… <Family highlight="boomdrive" /> …</main>
    <FamilyFooter current="boomdrive" />
  </body>
</html>
```

Themes follow Starlight's: dark on `:root`, light under
`:root[data-theme='light']`, and a page with no `data-theme` follows the
reader's setting. A site with one theme, as boomdrive-web is dark, sets
`data-theme` on `<html>`. A site with its own palette maps it onto the
tokens, so the bar, footer and diagram take its colours:

```css
:root {
  --ap-bg: var(--ground);
  --ap-bg-2: var(--ground-deep);
  --ap-bg-3: var(--ground-2);
  --ap-fg: var(--bone);
}
```

## The diagram

One loop, from what is noticed to what lands. headwater and eddy notice
events and print captures; millpond keeps them as an inbox, captures become
signals, and curation joins signals into items; millpond sends each item
down flume, which launches one agent in one worktree for it and tidies the
place once the work lands; an item is worked in its worktree or a
planner's plan, and a question in a sounding, whose accepted conclusion
comes back to millpond as a new item; sluice tests the work as merged and
lands it; timber publishes the landing, signed with its verdict attached,
so beta moves and environments converge; and the landed bump moves the
pin, so headwater stops reporting that release. Boomdrive is the Method the
loop belongs to.

It is CSS keyframes only (`src/diagram.ts`), a 20-second loop, so it moves
with scripts off. It draws three copies and shows one by the figure's own
width, so a site changes nothing to get the right one: wide, the stations in
a row with the flume standing between the inbox and the work, from 50rem;
square, the stations down the page with the flume lying across and the
three work stations side by side, from 32rem, which covers the column of a
Starlight page that keeps "On this page" (39.5rem at 1280 pixels); and
tall below that, on a phone. Under
the drawing the seven steps are text, each lit while it plays. A reader who
asks for reduced motion gets the drawing stopped at the loop's last step,
with every station holding what passed through it, and every step lit; a
button pauses it for anyone else.

## The acts

An act that more than one page of the family offers, such as a note on a
review or the accept that ends its round, has one design on every page:
the same words in each of its states, the same keys and the same look.
The theme holds each act's words and keys, its look and its browser
test, and every page takes them from here, a site's through the npm
package.

### Words and keys: `acts.json`

```json
{
  "cursor": {
    "next": { "label": "Next paragraph or item", "key": "ArrowDown", "also": ["j"] }
  },
  "acts": {
    "accept": {
      "label": "Accept", "key": "y", "signs": true,
      "waits": { "security-key": "Touch your security key to accept.", "passkey": "Use your passkey to accept." },
      "fails": { "timeout": ["The signature timed out.", "Try again, then touch your key when it blinks."] }
    }
  },
  "wait": { "left": "{time} left", "cancel": { "label": "Cancel", "key": "Escape" }, "untouched": "This key signs with no touch." }
}
```

- `cursor` holds the keys that move a review's one cursor: `previous`,
  `next`, `into` an item, `out` to the list, and `keys`, which shows every
  key.
- `acts` holds each act that a review offers: `note`, `send` (the notes),
  and the round's three answers, `accept`, `send-back` and `drop`. Each
  has its `label`, the `key` a page shows for it, the other keys that do
  the same in `also`, and `signs`, whether a person's key signs it. An
  act may give its `fields`, each with its `name` and `label` and
  `optional` where it may be left empty; the note's `save` and `close`;
  `waits`, the first line of the wait for each kind of key,
  `security-key` and `passkey`; and `fails`, each cause with its two
  lines, why and what to do next.
- `wait` holds the lines that the wait for any key shows beside the
  act's own: the time left, Cancel, and the line for a key that signs
  with no touch.

A key is the browser's name for it, `KeyboardEvent.key`, such as `y`,
`?`, `Enter` or `ArrowDown`; `Mod+Enter` is Command-Return on a Mac and
Control-Return elsewhere. The words hold three placeholders, which the
page fills: `{n}`, the paragraph's number; `{key}`, the key's name as
timber's key store gives it; and `{time}`, the time left, as `1:14`.

### Look: `acts.css`

`acts.css` draws each part of an act from the attributes a page writes, so
a page writes no class and no style of its own to draw one. It opens with
`@import './tokens.css';`, so one link to it draws the acts on a site that
builds the package and on a tool's page that serves the files side by
side, in both themes. It writes no colour, length or face: each is a
`--ap-` token (`style-comes-from-one-set-of-tokens`).

| Part | What the page writes |
|---|---|
| review | `data-ap-review` around it |
| list, item | `data-ap-list` around `data-ap-item="<id>"` elements |
| paragraph | `data-ap-paragraph="<n>"` and `tabindex="-1"` |
| note | `<form data-ap-note="<n>" hidden>` after its paragraph, with a `<label>` and a `<textarea name="words">`; `data-ap-state` is `saved` or `failed` once the page saves it |
| answers | `data-ap-answers` around `<button data-ap-act="accept">`, `"send-back"`, `"drop"`; `<button data-ap-act="send">` where the page sends notes, its `data-ap-state` `sent` or `failed` once the page sends them |
| key hint | `<kbd>` in a control, with the act's key; hidden at rest, and shown on the control's corner while ⌘ or Ctrl is held |
| wait | `data-ap-wait` in the answers, with lines `data-ap-line="do"`, `"key"`, `"left"`, `"untouched"`, and on a failure `"why"`, `"next"`, `"program"`; `<button data-ap-cancel>` |
| refusal | `data-ap-refusal`, with lines `"why"` and `"next"` |

`review.js` writes the rest: `aria-current="true"` on the marked
paragraph or item, `data-ap-draft` on a paragraph whose closed note holds
words, each control's tooltip, `data-ap-mod` on `<html>` while ⌘ or Ctrl
is held, and the key sheet, `<dialog data-ap-keys>`. A page that draws the
acts by a script of its own, as the cloud's React does, writes the same.

A control carries its words alone at rest. Its key is found in three
places (`every-move-has-a-key-shown-on-its-control`): its tooltip names
it, the key sheet lists it, and while the person holds ⌘ or Ctrl the
control shows its `<kbd>` as a badge across its top end corner, over the
control, so no control moves. The sheet shows its keys at all times.

```html
<link rel="stylesheet" href="/theme/acts.css" />
```

### Keys: `review.js`

`review.js` walks a review by keys on a page that a tool draws in HTML.
It is an ES module with no dependency and no build step: a tool serves
it beside `acts.json`, in the same folder, with `acts.json` as
`application/json`, and the page loads it as it is.

```html
<script type="module" src="/theme/review.js"></script>
```

It imports `./acts.json` with the type `json`, so every key it takes is
the one `acts.json` names, and a key changed there changes here with no
change to the script. It takes a key only while the focus is outside a
text field, and none held with Alt, or with Command or Control but
`Mod+Enter`. The cursor starts on the review's first paragraph; down or
`j` and up or `k` walk the paragraphs, staying at either end, and the
marked one carries `aria-current="true"` and is scrolled into view. On a
page with a list of items, the cursor starts on the first item, where up
and down walk the items; right or `l` steps into the marked item, onto
its first paragraph, and left or `h` back out to it.

Enter or `n` opens the note under the marked paragraph, the page's
`<form data-ap-note>`, with the focus in its box; the note is on the whole
paragraph, and the script selects no words. In the box, Command-Return
or Control-Return calls the form's `requestSubmit()`, so the page's own
handler saves it, by a script or a plain POST, and the cursor and the
focus go back to the paragraph. Escape closes the box and keeps its words
on the paragraph as a draft, marked `data-ap-draft`, in the browser's
local storage under `ap-draft:<path>:<item>:<n>`, through a reload and
through closing the tab, until the page marks the note
`data-ap-state="saved"`, or marks its send control
`data-ap-state="sent"`, which drops each draft of the page; a page drawn
with its send control marked sent keeps none. The script never reloads,
redraws or navigates the page.

Outside a text field, `y`, `b` and `d` click the page's control for
accept, send back and drop, and `Mod+Enter` its control for sending the
notes, each `data-ap-act="<act>"`; the page's control does the act and
asks for the touch, and a key whose control the page lacks or hides does
nothing. While a wait for a key shows, Escape clicks its
`data-ap-cancel`, and the page ends what it started for the act.

`?` shows the sheet of every key, a `<dialog data-ap-keys>` that the
script draws in the review: each row of its `<dl>` a `<div>` whose `<dt>`
holds a `<kbd data-ap-key="<key>">` for each key, as `acts.json` names
it, and whose `<dd>` holds its label. Escape closes it, and the cursor is
where it was.

Each control of an act, `data-ap-act`, `data-ap-cancel` and a note's
submit button, takes the tooltip `<label> · <key>`, as "Accept · y" or
"Cancel · esc": its label from `acts.json`, and its key as its `<kbd>`
names it, or as the sheet does where it holds none. The script writes it
as a `title` on each control in the review, those the page draws later
too, and keeps a `title` that the page writes itself. While the person
holds ⌘ or Ctrl, in a text field or outside one, the script marks
`<html>` with `data-ap-mod`, and `acts.css` shows each control's key; it
removes the mark once they let go, or once the page loses the focus.

### Browser tests: `act-tests.js`

`act-tests.js` holds the browser test of each act, which every page that
offers the act runs against itself
(`what-a-person-does-on-a-page-is-proved-in-a-browser`). Each is an async
function, `(page, options)`, handed a Playwright page that the suite has
loaded at a review, and `options.acts`, the `acts.json` of the same copy
of the package the page takes its words and keys from. It drives the
page by keys, as a person would, and resolves where the page keeps the
act's design; where the page departs, it throws an `Error` that names the
act, the step and what it found. It imports nothing, not even
Playwright, so a suite of any runner calls it:

```js
import { chromium } from 'playwright';
import acts from '@agentplot/site-theme/acts.json' with { type: 'json' };
import { note } from '@agentplot/site-theme/act-tests.js';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4000/review/42');
await note(page, { acts }); // opens a note, keeps its draft through a reload, saves it
await browser.close();
```

Each test finds the key of each control it meets where a person finds
it: the control's tooltip reads its label and its key, as "Accept · y",
the key as its `<kbd>` names it; the `<kbd>` shows only while it holds
Control, or Command on a Mac; and the key sheet, which it opens with `?`
and closes with Escape, lists the key with its label.

The note's test, `note(page, { acts })`, finds the note's keys on the
sheet, moves the cursor to the review's second paragraph, opens its note
with the note's key and checks its label, that the focus is in its box,
and its save's key, closes it with Escape and finds its draft through a
reload, then saves it with `Mod+Enter` and finds the words submitted and
the cursor and the focus back on the paragraph.

The round's answers, `accept`, `sendBack` and `drop`, each take the key
the page will ask for and how the act ends, by Cancel or by a failure:

```js
const key = { kind: 'security-key', name: 'YubiKey 5C on your keyring · security key' };
await accept(page, { acts, key, end: 'cancel' });
await sendBack(page, { acts, key, end: { fails: 'timeout', program: 'operation timed out' } });
```

Each finds the act's control with its label and its key, and its key
and Cancel's on the sheet, presses its key, and finds the wait in the
answers with its lines in order: what to do for the key's `kind`, the
key's `name`, "This key signs with no touch." where the key has
`touch: false`, and the time left beside Cancel, with Cancel's key. Ended
by Cancel, it presses Escape and finds the wait gone and the page's other
forms as they were; ended by a failure, it finds why, what to do next
and the program's own words, in that order.

`send(page, { acts })` finds its control's key and its row on the sheet,
presses `Mod+Enter` outside a text field and finds the page's control for
sending the notes activated. `cursor(page,
{ acts })` walks the paragraphs, or the items and into one where the page
has a list, by each of the cursor's keys, staying at either end, then
opens the key sheet, finds each key with its label, and closes it with
the cursor where it was. `tests` gives each test by its act's name in
`acts.json`, and the cursor's, so a suite can run every one.

### In a tool: the crate `site-theme`

A tool that draws its own page in HTML, as boom page, Rollway's page and
timber's status page do, takes the same files from the Rust crate
`site-theme`, at the repository's root. It gives `TOKENS_CSS`,
`ACTS_CSS`, `ACTS_JSON`, `REVIEW_JS` and `ACT_TESTS_JS`, each the bytes of
its file under `src/`, and `FILES`, each file's name with its text. The
tool serves `FILES` side by side under one folder of its page, each by
its name and its type (`text/css`, `application/json`,
`text/javascript`), since `acts.css` imports `./tokens.css` and
`review.js` imports `./acts.json`:

```rust
// GET /theme/<name>
fn theme(name: &str) -> Option<(&'static str, &'static str)> {
    let (_, text) = site_theme::FILES.iter().find(|(file, _)| *file == name)?;
    let kind = match name.rsplit_once('.')?.1 {
        "css" => "text/css; charset=utf-8",
        "json" => "application/json",
        "js" => "text/javascript; charset=utf-8",
        _ => return None,
    };
    Some((kind, text))
}
```

The crate holds no faces: `fonts.css` imports npm packages, which only a
bundler resolves. A tool's page draws in the tokens' fallback faces,
`system-ui` and `ui-monospace`, or the family's own where the host has
them installed. A tool writes `ACT_TESTS_JS` beside its own browser test
and calls each act's test from it.

## Installing

A site takes the theme from GitHub at a commit of main:

```json
"@agentplot/site-theme": "github:boomdrivedev/site-theme#<commit>"
```

To work on the theme beside a site, point the site at a local checkout for
a while (`"file:<path to the checkout>"`). bun links each of the package's
files into the site, so an edit shows at once and a new file needs
`bun install` again. Land the theme's change and return the site to a
commit of main before it lands.

A tool takes the crate from Git at the same commit:

```toml
[dependencies]
site-theme = { git = "https://github.com/boomdrivedev/site-theme", rev = "<commit>" }
```

The package ships its source: `.astro`, `.ts` and `.css` that the site's
Astro compiles, and the acts' `.css`, `.json` and `.js`, which a site's
bundler takes as they are. It needs `astro` 7.2 or later, and `@astrojs/starlight` 0.42
or later for the Starlight parts.

## Working on it

```sh
devenv shell               # bun, Biome, Playwright's Chromium, OpenSpec, Rust and moon, from devenv.nix
bun run demo               # http://localhost:4321/site-theme/
shots [dir]                # build the demo and screenshot it into dir
moon run ':#check-static' ':#check-openspec'  # the gate: each project's format, lint and typecheck, each dependency's licence, the specs and the open changes
moon run package:test      # the checks' cases, then the browser tests: the reference review and the built demo, in Chromium
moon run crate:test        # the crate's tests, then the crate packed as Cargo packs it
moon run ':#check-fast'    # every check but the specs' and the open changes': check-static's and both test tasks
```

moon runs each check as a task of its project (`.moon/workspace.yml`):
`package`, the npm package at the tree's root (`moon.yml`), and `crate`,
the crate, whose Rust is `crate/lib.rs` (`crate/moon.yml`). Each has a
format, lint, typecheck and test task. sluice's gate on every merge
requires the tasks tagged `check-static` and `check-openspec`, and runs no
test.

A change to the theme is OpenSpec's: `openspec/specs` holds what the
theme does, and each open change under `openspec/changes` its proposal,
design, tasks and the deltas to those specs. `package:openspec` runs
`check-openspec`, [plugin-openspec](https://github.com/boomdrivedev/plugin-openspec)'s
program, which `devenv.yaml` pins: it validates the specs and each open
change with `openspec validate --strict`, and that each change archives
cleanly. OpenSpec's skills and commands for Claude are under `.claude/`,
as the pinned OpenSpec writes them.

The demo in `demo/` takes the theme both ways: a Starlight site standing in
for millpond's, plain Astro pages under `/plain/<member>/`, one per member
with the diagram highlighted for it, and `/plain/boomdrive-web/`, with
boomdrive-web's palette mapped onto the tokens. `/doc/` is an ordinary
Starlight page with the diagram beside "On this page". It has no package.json of its
own: it runs on this package's dev dependencies and reaches the theme by
the package's name and exports, as a site does. `shots` writes each page at
1280 and 390 pixels in both themes, the diagram for each member, ten frames
of the loop and the reduced-motion still.

## Licence

The theme is licensed under either of

- the Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE)), or
- the MIT licence ([LICENSE-MIT](LICENSE-MIT)),

at your option. Copyright (c) 2026 MadSwan LLC.

A contribution comes in under the same two licences, with a Developer
Certificate of Origin sign-off on each of its commits
([CONTRIBUTING.md](CONTRIBUTING.md)).

No dependency may bind the theme's licence
(`a-tools-dependencies-leave-its-license-free`). `package:licenses`, in
sluice's gate on every merge, reads the licence of each package that bun
has installed, the fonts the theme ships and the demo's Astro alike,
against `licenses.toml`, and fails a package with no licence or with
only licences off its list. The list is the family's, with the
permissive licences the tree holds beside it; three packages are let
through by name, the fonts under the SIL Open Font License, lightningcss
under MPL-2.0 and sharp's libvips under LGPL-3.0, and
[docs/adr/0001](docs/adr/0001-the-fonts-lightningcss-and-libvips-leave-the-theme-free.md)
holds why each leaves the theme free, and
[docs/adr/0002](docs/adr/0002-the-licence-check-reads-each-installed-package-json-with-a-script-of-the-themes-own.md)
how the check reads. It reads the tree installed on the host it runs on,
so a package bun installs only on another host is read there.
