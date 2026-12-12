---
number: 1
title: The fonts, lightningcss and libvips leave the theme free
status: proposed
date: 2026-12-12
decision-makers:
- the code stage of the chore site-theme-is-licensed-mit-or-apache-2-0
---

# The fonts, lightningcss and libvips leave the theme free

Status: proposed, until the user has seen it as a record. The choice is
the chore's code stage's own, made on the rule written and cheap to
change: six entries of `licenses.toml`.

Deciders: the code stage of the chore
`site-theme-is-licensed-mit-or-apache-2-0`, which found the packages.

Sources: `a-tools-dependencies-leave-its-license-free@76620f367e51`,
`each-tool-is-licensed-mit-or-apache-2-0@8a2fd4e35b19`; headwater's
record 0009, `version-ranges' MPL-2.0 leaves headwater free`; the SIL
Open Font License 1.1, its preamble and condition 5; the Mozilla Public
License 2.0, section 3.3; the GNU Lesser General Public License 3.0,
section 4.

## Context and problem statement

The theme is licensed MIT OR Apache-2.0, and its gate fails a dependency
that has no licence or a licence that would bind the theme's own
(`a-tools-dependencies-leave-its-license-free`). The invariant names a
strong copyleft licence, such as GPL-3.0, as one that binds each binary
that links it, and MIT, Apache-2.0, BSD and ISC as ones that do not.

When `bun run licenses` first read the 282 packages that bun installs
from `bun.lock`, every package passed the family's list, or a permissive
licence beside it, but these:

- `@fontsource/ibm-plex-mono`, `@fontsource/ibm-plex-sans` and
  `@fontsource/space-grotesk`, under OFL-1.1. They are the theme's own
  dependencies: `tokens.css` takes them, and each site gets them with the
  theme.
- `lightningcss` and its build for the host, under MPL-2.0. Vite takes
  it to parse CSS in the demo's build. The theme ships none of it.
- `@img/sharp-libvips-<host>`, under LGPL-3.0-or-later: libvips, which
  sharp loads as a shared library when Astro builds images. Astro takes
  sharp as an optional dependency. The theme ships none of it.

The Open Font License's copyleft holds the font and the fonts made from
it. It lets the font be bundled with any software, and keeps no document
or program that uses the font from carrying its own licence. MPL-2.0 is
a copyleft on each of its own files, and a larger work that holds them
may carry its own licence. LGPL-3.0's copyleft holds the library, and a
program that links it as a shared library may carry its own terms. None
binds the licence of code it does not cover.

## Considered options

1. Allow each licence to the packages that hold it alone, by name in
   `licenses.toml`'s exceptions, a name ending in `*` for a package built
   once for each host, and keep the list the family's.
2. Add OFL-1.1, MPL-2.0 and LGPL-3.0-or-later to the list, for every
   package.
3. Take no package under them: self-host the three fonts' files with no
   package, and build the demo with no Vite CSS parser and no image
   service.

## Decision outcome

Option 1. Each of the three leaves the theme free to be MIT OR
Apache-2.0, so by the invariant's own words the gate lets it through.
Naming the packages keeps the theme's list the family's, as headwater
named `version-ranges`, and a second package under one of these licences
fails the gate until a change names it, so each is seen once.

Option 2 lets every later package under a weak copyleft in unseen, and
parts the theme's list from the family's. Option 3 drops the fonts that
give the family its type, and rebuilds the demo around Astro's own
tools, for licences that do not bind the theme.

### Consequences

- `bun run licenses` passes with these packages, and fails another
  package whose only licence is OFL-1.1, MPL-2.0 or LGPL-3.0-or-later.
- A name ending in `*` admits each host's build of lightningcss and of
  libvips, and also any later package whose name begins the same.
- A site that takes the theme ships the three fonts under OFL-1.1,
  beside the theme under MIT OR Apache-2.0. The fonts' packages hold
  their licence.
- If the user rules that a weak copyleft binds a tool's licence, this
  record is superseded and option 3 is the change that follows.
