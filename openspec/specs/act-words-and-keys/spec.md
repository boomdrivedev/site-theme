# act-words-and-keys Specification

## Purpose
`acts.json` is the one source of each act's label, key, fields and words
in each of its states, and of the keys that move a review's cursor, so
that every page of the family says and takes the same for each act.

## Requirements

### Requirement: One file holds every act of a review

The package SHALL hold `acts.json`, whose `acts` object has one entry for
each act that a review offers: `note`, `send`, `accept`, `send-back` and
`drop`. Each entry SHALL give a `label`, the `key` that a page shows for
the act, the other keys that do the same in `also`, and whether a
person's key signs the act in `signs`.

#### Scenario: Each act of a review has its entry

- **WHEN** the acts check reads `acts.json`
- **THEN** it finds `note`, `send`, `accept`, `send-back` and `drop` under `acts`, each with a label and a key that are not empty, and `signs` true for `accept`, `send-back` and `drop` alone

### Requirement: The note's words

The `note` entry SHALL read: label "Note", key `Enter`, also `n`, no
signature; one field `words` labelled "Your note on ¶{n}"; `save` with
key `Mod+Enter` and label "Save"; `close` with key `Escape` and the words
"Your words stay here as a draft."; and the failure `not-saved`, "Your
note wasn't saved." then "Your words are still here. Save it again."

#### Scenario: The note's entry

- **WHEN** the acts check reads the `note` entry
- **THEN** it holds each label, key and word that the requirement gives, and no other field

### Requirement: The words for sending the notes

The `send` entry SHALL read: label "Send notes", key `Mod+Enter`, no
signature, no field; and the failure `not-sent`, "Your notes weren't
sent." then "They're still here. Send them again."

#### Scenario: The send's entry

- **WHEN** the acts check reads the `send` entry
- **THEN** it holds the label, the key and the two lines of `not-sent` that the requirement gives

### Requirement: The words of the round's three answers

`accept` (key `y`), `send-back` (`b`) and `drop` (`d`) SHALL be signed,
labelled "Accept", "Send back" and "Drop". `send-back` and `drop` SHALL
each have one optional field `reason`, labelled "Why you send it back"
and "Why you drop it". Each SHALL give its `waits`, one line for each
kind of key, `security-key` and `passkey`.

#### Scenario: What each answer asks while the key waits

- **WHEN** the acts check reads the three answers
- **THEN** `accept` waits with "Touch your security key to accept." and "Use your passkey to accept.", `send-back` with "Touch your security key to send it back." and "Use your passkey to send it back.", and `drop` with "Touch your security key to drop it." and "Use your passkey to drop it."

#### Scenario: The reasons are optional

- **WHEN** the acts check reads the fields of `send-back` and `drop`
- **THEN** each has the one field `reason` with its label and `optional` true, and `accept` has no field

### Requirement: The failures of a signature

Each of the three answers SHALL give the same two failures, each as a
pair of lines, why and what to do next: `timeout`, "The signature timed
out." then "Try again, then touch your key when it blinks."; and
`no-key`, "The page couldn't reach {key}." then "Check that it's plugged
in, then try again."

#### Scenario: Every answer fails in the same words

- **WHEN** the acts check reads the `fails` of `accept`, `send-back` and `drop`
- **THEN** each holds `timeout` and `no-key` with the lines that the requirement gives, and no other cause

### Requirement: The wait's shared lines

`acts.json` SHALL hold a `wait` object with the lines that the wait for
any key shows beside the act's own: the time left, "{time} left"; Cancel,
with label "Cancel" and key `Escape`; and, for a key that signs with no
touch, "This key signs with no touch."

#### Scenario: The wait's entry

- **WHEN** the acts check reads `wait`
- **THEN** it holds `left`, `cancel` with its label and key, and `untouched`, each as the requirement gives it

### Requirement: The cursor's keys

`acts.json` SHALL hold a `cursor` object with the keys that move a
review's one cursor, each with a label for the key sheet: `previous`
(`ArrowUp`, also `k`), `next` (`ArrowDown`, also `j`), `into`
(`ArrowRight`, also `l`), `out` (`ArrowLeft`, also `h`) and `keys` (`?`),
which shows every key.

#### Scenario: The cursor's entry

- **WHEN** the acts check reads `cursor`
- **THEN** it holds the five moves with the keys that the requirement gives, each with a label that is not empty

### Requirement: Every key is the browser's name and taken once

Each key in `acts.json` SHALL be the browser's name for it, as a
keyboard event gives it, or `Mod+` and such a name, where Mod is Command
or Control. Among the keys that a review takes outside a text field, the
cursor's keys and each act's `key` and `also`, no key SHALL be taken
twice.

#### Scenario: A key with another name

- **WHEN** the acts check validates a copy of `acts.json` whose `accept` key is `Return`
- **THEN** it fails, naming `accept` and `Return`

#### Scenario: Two entries on one key

- **WHEN** the acts check validates a copy whose `drop` key is `y`
- **THEN** it fails, naming `accept`, `drop` and `y`

#### Scenario: The file as written

- **WHEN** the acts check validates `acts.json` as the package holds it
- **THEN** it finds no failure

### Requirement: Words hold only the placeholders a page fills

The words of `acts.json` SHALL hold no placeholder but `{n}`, the
paragraph's number, `{key}`, the key's name as timber's key store gives
it, and `{time}`, the time left.

#### Scenario: An unknown placeholder

- **WHEN** the acts check validates a copy of `acts.json` whose note field is labelled "Your note on {paragraph}"
- **THEN** it fails, naming `note` and `{paragraph}`
