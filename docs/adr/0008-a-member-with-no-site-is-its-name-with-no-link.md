---
number: 8
title: A member with no site is its name with no link
status: proposed
date: 2026-12-24
decision-makers:
- boomdrive-planner
- the propose stage of the change site-themes-family-list-gives-each-site-its-decided-address
---

# A member with no site is its name with no link

Status: proposed, until the user has seen it as a record.

Deciders: boomdrive-planner, that Rollway's name has no link and that the
design books go; the change's propose stage, how the name looks.

Sources: `a-family-site-links-another-only-at-site-themes-address-for-it@566502be506b`;
`each-tools-site-is-served-at-its-own-name-under-boomdrive-dev@bb6f8621e541`.

## Context and problem statement

The family list gives each site's address, and a repository's address is
no site's. Rollway has no site yet, and the bar and the footer drew a link
for every member.

## Considered options

1. The member's name in the link's place, with no link.
2. The member left out of the bar and the footer until it has a site.
3. The name in a fainter ink, with no link.

## Decision outcome

Option 1. In the list, `site` is left out. The name keeps the type, ink
and dot that the others have, and its ring still says that the tool is not
built. It takes no focus and does not change under the pointer, and the
footer shows no "Site" link for it. Option 2 hides a member that the
diagram's family and the README name. Option 3 loses contrast.

### Consequences

- A member gains its link once its `site` is written in `src/family.ts`.
- Code that reads `site` handles a member with none.
