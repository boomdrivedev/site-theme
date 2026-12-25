# family-list Specification

## Purpose
The family list gives the one address of each family site, which every
site's bar and footer link, so an address changes in one place
(`a-family-site-links-another-only-at-site-themes-address-for-it`).

## Requirements

### Requirement: Each family site has its decided address

The family list SHALL give Boomdrive's site at `https://boomdrive.dev/`,
timber's at `https://timber.dev/`, and each other tool's site at
`https://<tool>.boomdrive.dev/`, and the tools page at
`https://boomdrive.dev/tools/`. Each address SHALL be https and end with a
slash. The list SHALL hold no `github.io` address, and SHALL give no
repository's address as a site.

#### Scenario: The addresses of the list

- **WHEN** the family list's test reads each member and the tools page
- **THEN** each member with a site has exactly its decided address, and the tools page is `https://boomdrive.dev/tools/`

#### Scenario: The form of each address

- **WHEN** the family list's test reads each address that the list holds
- **THEN** each is https, ends with a slash, and is at `boomdrive.dev`, a name under it, or `timber.dev`

### Requirement: A member with no site is shown with no link

The family list SHALL give no address for a member that has no site, as
Rollway has none. The bar and the footer SHALL show that member's name,
status and line as they show any other's, with no link and no change under
the pointer.

#### Scenario: Rollway in the bar and the footer

- **WHEN** the browser check opens a page of the built demo
- **THEN** the bar and the footer each show Rollway's name outside any link, and the footer gives it no "Site" link

#### Scenario: Every other member is linked

- **WHEN** the browser check opens a page of the built demo
- **THEN** the bar and the footer link each other member's name to the address that the list gives it

### Requirement: The family links no design book

The family list SHALL give no member a design book, and the footer SHALL
link none.

#### Scenario: The footer's links

- **WHEN** the browser check reads the footer of a page of the built demo
- **THEN** each member with a site has the one link "Site" under its line, and no link reads "Design book"
