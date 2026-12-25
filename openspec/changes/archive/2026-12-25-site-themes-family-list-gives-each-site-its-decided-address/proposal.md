# Proposal

## Why

The bar and the footer of every family site lead a reader to old copies on
GitHub Pages, because the family list still gives those addresses. Each
site is served at its decided address
(`a-family-site-links-another-only-at-site-themes-address-for-it@566502be506b`,
`each-tools-site-is-served-at-its-own-name-under-boomdrive-dev@bb6f8621e541`).

## What Changes

- Each member with a site carries its decided address: Boomdrive at
  `https://boomdrive.dev/`, timber at `https://timber.dev/`, and headwater,
  eddy, millpond, boom, flume and sluice each at
  `https://<name>.boomdrive.dev/`. The tools page stays at
  `https://boomdrive.dev/tools/`.
- **BREAKING** A member's `site` is optional. Rollway has no site yet, so
  the list gives none, and the bar and the footer show its name with no
  link.
- **BREAKING** No member has a design book: the `book` field goes, with the
  footer's "Design book" links and the link in the status banner.
- A test holds each address of the list to that form.
- The README and the demo's configuration name no old address.

## Capabilities

### New Capabilities

- `family-list`: the address that the theme gives for each family site, and how the bar and the footer show a member with a site and one with none.

### Modified Capabilities

None.

## Impact

- `src/family.ts`, `src/FamilyBar.astro`, `src/FamilyFooter.astro`,
  `src/starlight/Banner.astro`, `README.md`, `demo/astro.config.mjs`, and
  tests under `scripts/` and `tests/browser/`.
- A site takes the addresses once it pins a commit that holds them. No tag is
  made: the sites take site-theme by its commit.
