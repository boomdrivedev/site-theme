# Design

## Context

See proposal.md for why. `src/family.ts` builds most addresses from one
constant, `pages`, at the organization's `github.io` address, and gives
Rollway its repository. `FamilyBar.astro` and `FamilyFooter.astro` draw a
link for every member; `Banner.astro` and the footer draw `book`.

This design relies on, in Boom:

- `a-family-site-links-another-only-at-site-themes-address-for-it@566502be506b`:
  the list gives each address, a repository's address in place of a site
  breaks the rule, and "a member with no site, shown with no link" keeps it.
- `each-tools-site-is-served-at-its-own-name-under-boomdrive-dev@bb6f8621e541`:
  each tool at its name under `boomdrive.dev`, timber at `timber.dev`.

boomdrive-planner's brief of 2026-12-24 settles the rest: Rollway has no
site yet, and the old design books are taken off the web, Boom holding the
design. It departs from no part of boomdrivedev/blueprints that names an
address.

## Goals / Non-Goals

**Goals:** one correct address for each site, held by a test.

**Non-Goals:** the package's name, and the version's tag, which names a
landed commit and so is made after this change lands.

## Decisions

1. **Each address is written out, with no constant or rule that builds it.**
   A reader and a search find it as it is served. Not taken: building it
   from the member's id, which hides the two exceptions and would give
   Rollway an address that nothing serves.
2. **`site` is optional, and Rollway leaves it out.** The typecheck then
   makes each reader of the list handle a member with none. Not taken: an
   empty string, which draws a link to the page itself.
3. **A name with no link is a `<span>` in the link's place**, in the same
   type, ink and dot, so the bar's row stays even; Rollway's ring still
   says that it is not built. It takes no hover, no focus and no hand
   under the pointer. The footer draws no row of links under it. Not
   taken: leaving the member out, since the list and the diagram name it;
   and a fainter ink, which would fall under the contrast that the text
   needs.
4. **The banner is the one sentence "<tool> is designed, not built."** It
   linked only the book.
5. **The demo's `site` is `http://localhost:4321`**, where `bun run demo`
   serves it. Nothing serves the demo on the web.

## Risks / Trade-offs

- A site that reads `book`, or `site` as always present, fails its
  typecheck on this version → it drops the read when it moves its pin.
- The version also carries what main already holds since v0.1.3, among it
  the faces' move from `tokens.css` to `fonts.css` → a site that imports
  `tokens.css` alone imports `fonts.css` beside it, as the README says.
