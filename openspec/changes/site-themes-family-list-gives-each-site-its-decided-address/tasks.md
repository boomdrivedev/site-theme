# Tasks

Each check runs as `sluice exec bolt/site-theme-gives-each-family-site-its-address -- <command>`.

## 1. The list

- [ ] 1.1 `scripts/family.test.ts` holds each member's address, the tools page's, and the form of every address in the list, and `src/family.ts` gives each site its decided address, Rollway none and no member a book, with `pages` gone and `site` optional. Check: `bun test ./scripts/family.test.ts`

## 2. What draws it

- [ ] 2.1 `src/FamilyBar.astro` and `src/FamilyFooter.astro` show a member with no site as its name with no link, and the footer links no design book; `tests/browser/family.test.ts` holds both on the built demo. Check: `bash -c 'bun run demo:build && bun test ./tests/browser/family.test.ts'`
- [ ] 2.2 `src/starlight/Banner.astro` says "<tool> is designed, not built." and links nothing. Check: `moon run package:typecheck`

## 3. The words

- [ ] 3.1 `README.md` gives each site's address, Rollway's lack of one, no design book, and the repository's address under `boomdrivedev`; `demo/astro.config.mjs` names `http://localhost:4321`; `docs/adr/0008-a-member-with-no-site-is-its-name-with-no-link.md` records the look. Check: `bash -c '! grep -nE "github\.io|github(:|\.com/)agentplot|[Dd]esign book" README.md demo/astro.config.mjs'`
