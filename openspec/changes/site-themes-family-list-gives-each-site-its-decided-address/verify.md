# Verify: site-themes-family-list-gives-each-site-its-decided-address

Verified on `change/site-themes-family-list-gives-each-site-its-decided-address`
at `cf6f5bc`, against `bolt/site-theme-gives-each-family-site-its-address`.

**Verdict: holds, to be archived.** The checks pass. Every task is done. The
change validates under `--strict`. Each requirement and scenario of its spec
is met by the work.

## The checks

`sluice exec bolt/site-theme-gives-each-family-site-its-address` ran once and
**passed**: 4 tasks, 3 of them replayed from earlier results, with 1 result
recorded for `cf6f5bc`.

| Task | Outcome |
|---|---|
| `package:format` (replayed) | 30 files, no fixes |
| `package:lint` (replayed) | passes, with 17 warnings and 5 infos; one warning, a non-null assertion, is in the new `tests/browser/family.test.ts` |
| `package:typecheck` (replayed) | 26 files, 0 errors |
| `package:openspec` | 5 specs and 1 open change, each valid under `--strict`, the change archiving to specs that pass it |

The gate runs no test, so this stage ran neither `scripts/family.test.ts`
nor `tests/browser/family.test.ts`. Their passing rests on the apply stage,
which ticked tasks 1.1 and 2.1. This stage read both files, and checked what
they assert as below.

## OpenSpec

Both commands ran in the devenv shell, with OpenSpec 1.14.3.

- `openspec instructions apply --change <this change> --json`: `state` is
  `all_done`, 5 of 5 tasks.
- `openspec validate <this change> --strict`: the change is valid.

## Each requirement against the work

The list was read by loading `src/family.ts`. The links were read from the
HTML of the demo as the apply stage left it built in `demo/dist`, on
`/page/` (Starlight) and `/plain/rollway/` (plain Astro). That build is
later than the last commit to touch `src/`.

| Requirement | Scenario | Found |
|---|---|---|
| Each family site has its decided address | The addresses of the list | met: the eight sites and the tools page are exactly as decided; `family.test.ts` compares each |
| | The form of each address | met: each is https, ends with a slash, and is at `boomdrive.dev`, a name under it, or `timber.dev`; the test reads every address that the module exports |
| A member with no site is shown with no link | Rollway in the bar and the footer | met: its name, status and line show on both pages, with no link and no "Site"; the hover rules match only `a` |
| | Every other member is linked | met: each name links to the list's address in the bar and the footer, on both pages |
| The family links no design book | The footer's links | met: each member with a site has the one link "Site"; neither page holds "design book"; no member has `book` |

Outside the spec, the banner is the one sentence with no link, and task
3.1's search of `README.md` and `demo/astro.config.mjs` finds nothing.

## Left as it is

Neither is in the change's scope, and neither fails a requirement:

- `openspec/config.yaml` still says that a site takes the package "from
  GitHub at a tag"; the README now says at a commit.
- The sample commit message in `CONTRIBUTING.md` still names a design book.
