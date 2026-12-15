// The browser test of each act, which every page that offers the act runs
// against itself, so each page proves the act's look, words and keys from
// one source (what-a-person-does-on-a-page-is-proved-in-a-browser).
//
// Each test is an async function, `(page, options)`: `page` is a
// Playwright page that the caller has loaded at a review, and
// `options.acts` is the parsed acts.json of the caller's own copy of the
// package, the same the page takes its words and keys from. A test drives
// the page with Playwright's own calls, as a person would by keys, and
// resolves where the page keeps the act's design; where the page departs,
// it throws an Error whose message names the act, the step and what it
// found. It imports nothing, so a suite of any runner calls it, and the
// crate gives it as text that a tool writes beside its own test.

// The words of acts.json with their placeholders filled.
const fill = (words, values) => words.replace(/\{(\w+)\}/g, (all, name) => (name in values ? String(values[name]) : all));

// A key of acts.json as Playwright presses it: Mod is Command on a Mac and
// Control elsewhere.
const press = (page, key) => page.keyboard.press(key.replace(/^Mod\+/, 'ControlOrMeta+'));

// Throws the act's failure: the act, the step and what the test found.
function departs(act, step, found) {
  throw new Error(`${act}: ${step}: ${found}`);
}

// Waits for `ready` in the page, or departs with what `found` reads then.
async function waitFor(page, act, step, ready, found, timeout, arg) {
  try {
    await page.waitForFunction(ready, arg, { timeout });
  } catch {
    departs(act, step, await found());
  }
}

// What the cursor marks: a paragraph, by its number and its item's id, or
// an item, with its place among its siblings.
const markedNow = (page) =>
  page.evaluate(() => {
    const review = document.querySelector('[data-ap-review]');
    const marked = review?.querySelectorAll('[aria-current="true"]') ?? [];
    if (marked.length !== 1) return { count: marked.length };
    const [e] = marked;
    const list = review.querySelector('[data-ap-list]');
    const items = [...(list?.querySelectorAll('[data-ap-item]') ?? [])];
    if (e.matches('[data-ap-item]')) {
      return { count: 1, kind: 'item', item: e.getAttribute('data-ap-item'), place: items.indexOf(e) };
    }
    const item = (list && e.closest('[data-ap-item]')) || null;
    const scope = item ?? review;
    return {
      count: 1,
      kind: 'paragraph',
      n: e.getAttribute('data-ap-paragraph'),
      item: item?.getAttribute('data-ap-item') ?? null,
      itemPlace: item ? items.indexOf(item) : -1,
      place: [...scope.querySelectorAll('[data-ap-paragraph]')].indexOf(e),
    };
  });

// How the cursor's mark reads in a message.
const named = (at) =>
  at.count !== 1
    ? `${at.count} paragraphs or items are marked`
    : at.kind === 'item'
      ? `the item "${at.item}" is marked`
      : `¶${at.n}${at.item ? ` of "${at.item}"` : ''} is marked`;

// Waits for the review to load with one paragraph or item marked.
async function loaded(page, act, timeout) {
  await waitFor(
    page,
    act,
    'the review loads',
    () => document.querySelectorAll('[data-ap-review] [aria-current="true"]').length === 1,
    async () => named(await markedNow(page)),
    timeout,
  );
  return markedNow(page);
}

// A paragraph, its note and the focus, as the page shows them.
const paragraphNow = (page, at) =>
  page.evaluate(({ item, n }) => {
    const review = document.querySelector('[data-ap-review]');
    const scope = item == null ? review : review?.querySelector(`[data-ap-item="${CSS.escape(item)}"]`);
    const paragraph = scope?.querySelector(`[data-ap-paragraph="${CSS.escape(n)}"]`);
    const note = scope?.querySelector(`[data-ap-note="${CSS.escape(n)}"]`);
    const box = note?.querySelector('textarea[name="words"]') ?? note?.querySelector('textarea');
    const focus = document.activeElement;
    const focusNamed =
      focus === box
        ? "the note's box"
        : focus === paragraph
          ? `¶${n}`
          : focus?.hasAttribute('data-ap-paragraph')
            ? `¶${focus.getAttribute('data-ap-paragraph')}`
            : (focus?.tagName.toLowerCase() ?? 'nothing');
    return {
      found: Boolean(paragraph),
      hasNote: Boolean(note && box),
      marked: paragraph?.getAttribute('aria-current') === 'true',
      draft: paragraph?.hasAttribute('data-ap-draft') ?? false,
      open: Boolean(note?.checkVisibility()),
      label: note?.querySelector('label')?.textContent?.trim() ?? null,
      focus: focusNamed,
      words: box?.value ?? null,
      state: note?.getAttribute('data-ap-state') ?? null,
    };
  }, at);

// Walks the cursor from its start to a paragraph, by the cursor's keys:
// down to its item and into it where the review has a list, then down to
// the paragraph.
async function walkTo(page, acts, at) {
  if (at.itemPlace >= 0) {
    for (let i = 0; i < at.itemPlace; i += 1) await press(page, acts.cursor.next.key);
    await press(page, acts.cursor.into.key);
  }
  for (let i = 0; i < at.place; i += 1) await press(page, acts.cursor.next.key);
}

/**
 * The note: the note's key opens the note under the marked paragraph, with
 * its label and the focus in its box; its close key keeps the words as a
 * draft through a reload, and its save key submits the words and puts the
 * cursor back on the paragraph.
 *
 * @param {import('playwright').Page} page a page loaded at a review
 * @param {{ acts: object, words?: string, timeout?: number }} options
 */
export async function note(page, { acts, words = 'A note kept as a draft, then saved', timeout = 5000 }) {
  const act = 'note';
  const { note } = acts.acts;

  // The cursor marks a paragraph past the first, in an item where the
  // review has a list.
  let at = await loaded(page, act, timeout);
  if (at.kind === 'item') {
    await press(page, acts.cursor.into.key);
    at = await markedNow(page);
    if (at.kind !== 'paragraph') departs(act, `stepping into an item with ${acts.cursor.into.key}`, named(at));
  }
  await press(page, acts.cursor.next.key);
  at = await markedNow(page);
  if (at.count !== 1 || at.kind !== 'paragraph') departs(act, `marking a paragraph with ${acts.cursor.next.key}`, named(at));
  const where = `¶${at.n}`;
  const label = fill(note.fields[0].label, { n: at.n });

  // The note's key opens its note, labelled, with the focus in its box.
  const opening = `opening the note with ${note.key}`;
  await press(page, note.key);
  let now = await paragraphNow(page, at);
  if (!now.hasNote) departs(act, opening, `${where} has no note form with a box`);
  if (!now.open) departs(act, opening, `the note under ${where} did not open`);
  if (now.label !== label) departs(act, opening, `its label reads "${now.label}", where acts.json gives "${label}"`);
  if (now.focus !== "the note's box") departs(act, opening, `the focus is on ${now.focus}, not in the note's box`);

  // The close key keeps the words on the paragraph as a draft.
  const closing = `closing the note with ${note.close.key}`;
  await page.keyboard.insertText(words);
  await press(page, note.close.key);
  now = await paragraphNow(page, at);
  if (now.open) departs(act, closing, `the note under ${where} is still open`);
  if (!now.draft) departs(act, closing, `${where} shows no draft`);
  if (!now.marked) departs(act, closing, named(await markedNow(page)));
  if (now.focus !== where) departs(act, closing, `the focus is on ${now.focus}, not on ${where}`);

  // The draft stays through a reload, and the note's key opens it again
  // with its words.
  const reloading = 'reloading the page';
  await page.reload();
  await loaded(page, act, timeout);
  now = await paragraphNow(page, at);
  if (!now.draft) departs(act, reloading, `${where} shows no draft after the reload`);
  await walkTo(page, acts, at);
  if (!(await paragraphNow(page, at)).marked) departs(act, reloading, named(await markedNow(page)));
  const reopening = `opening the draft with ${note.key}`;
  await press(page, note.key);
  now = await paragraphNow(page, at);
  if (!now.open) departs(act, reopening, `the note under ${where} did not open`);
  if (now.words !== words) departs(act, reopening, `its box holds "${now.words}", not the draft "${words}"`);
  if (now.focus !== "the note's box") departs(act, reopening, `the focus is on ${now.focus}, not in the note's box`);

  // The save key submits the words, closes the box and puts the cursor
  // and the focus back on the paragraph; once the page marks the note
  // saved, its draft is gone. What the form submits is kept in the tab, so
  // a page that saves by a plain POST shows it too.
  const saving = `saving the note with ${note.save.key}`;
  await page.evaluate(({ item, n }) => {
    const review = document.querySelector('[data-ap-review]');
    const scope = item == null ? review : review.querySelector(`[data-ap-item="${CSS.escape(item)}"]`);
    const form = scope.querySelector(`[data-ap-note="${CSS.escape(n)}"]`);
    sessionStorage.removeItem('ap-act-test:submitted');
    form.addEventListener(
      'submit',
      () => sessionStorage.setItem('ap-act-test:submitted', JSON.stringify([...new FormData(form)])),
      { capture: true, once: true },
    );
  }, at);
  await press(page, note.save.key);
  await waitFor(
    page,
    act,
    saving,
    () => sessionStorage.getItem('ap-act-test:submitted') !== null,
    async () => 'the page had no form submitted',
    timeout,
  );
  const submitted = await page.evaluate(() => JSON.parse(sessionStorage.getItem('ap-act-test:submitted')));
  const field = note.fields[0].name;
  const sent = submitted.find(([name]) => name === field)?.[1];
  if (sent !== words) departs(act, saving, `the form submitted ${field} "${sent}", not "${words}"`);
  await waitFor(
    page,
    act,
    saving,
    ({ item, n }) => {
      const review = document.querySelector('[data-ap-review]');
      const scope = item == null ? review : review?.querySelector(`[data-ap-item="${CSS.escape(item)}"]`);
      return scope?.querySelector(`[data-ap-note="${CSS.escape(n)}"]`)?.getAttribute('data-ap-state') === 'saved';
    },
    async () => `the page never marked the note under ${where} saved`,
    timeout,
    at,
  );
  now = await paragraphNow(page, at);
  if (now.open) departs(act, saving, `the note under ${where} is still open`);
  if (now.draft) departs(act, saving, `${where} still shows a draft once saved`);
  if (!now.marked) departs(act, saving, named(await markedNow(page)));
  if (now.focus !== where) departs(act, saving, `the focus is on ${now.focus}, not on ${where}`);
  await page.evaluate(() => sessionStorage.removeItem('ap-act-test:submitted'));
}
