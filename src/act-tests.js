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
const fill = (words, values) =>
  words.replace(/\{(\w+)\}/g, (all, name) => (name in values ? String(values[name]) : all));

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

// The first control that shows for a selector, as the page shows its key:
// its tooltip, its <kbd>'s words, and whether the <kbd> shows.
const keyOf = (page, selector) =>
  page.evaluate((selector) => {
    const control = [...document.querySelectorAll(selector)].find((c) => c.checkVisibility());
    if (!control) return null;
    const kbd = control.querySelector('kbd');
    return {
      tooltip: control.getAttribute('title'),
      key: kbd?.textContent.trim() ?? null,
      shown: Boolean(kbd?.checkVisibility()),
    };
  }, selector);

// Whether the key of the first control that shows for a selector shows.
const keyShows = (selector) =>
  [...document.querySelectorAll(selector)]
    .find((c) => c.checkVisibility())
    ?.querySelector('kbd')
    ?.checkVisibility() === true;
const keyHidden = (selector) =>
  [...document.querySelectorAll(selector)]
    .find((c) => c.checkVisibility())
    ?.querySelector('kbd')
    ?.checkVisibility() === false;

// Checks a control's key where the person finds it on the control: its
// tooltip reads its label and its key, as "Accept · y", the key as its
// <kbd> names it, and the <kbd> shows only while ⌘ or Ctrl is held
// (every-move-has-a-key-shown-on-its-control).
async function keyOnControl(page, act, step, selector, label, timeout) {
  const rest = await keyOf(page, selector);
  if (!rest) departs(act, step, `no ${label} shows`);
  if (rest.key === null) departs(act, step, `its ${label} holds no <kbd> with its key`);
  const tooltip = `${label} · ${rest.key}`;
  if (rest.tooltip !== tooltip) {
    const read = rest.tooltip === null ? 'it has no tooltip' : `its tooltip reads "${rest.tooltip}"`;
    departs(act, step, `${read}, where it should read "${tooltip}"`);
  }
  if (rest.shown) departs(act, step, `its key "${rest.key}" shows at rest, with no ⌘ or Ctrl held`);
  await page.keyboard.down('ControlOrMeta');
  try {
    await waitFor(
      page,
      act,
      step,
      keyShows,
      async () => `its key "${rest.key}" does not show while ⌘ or Ctrl is held`,
      timeout,
      selector,
    );
  } finally {
    await page.keyboard.up('ControlOrMeta');
  }
  await waitFor(
    page,
    act,
    step,
    keyHidden,
    async () => `its key "${rest.key}" still shows once ⌘ or Ctrl is let go`,
    timeout,
    selector,
  );
}

// Checks that the key sheet lists each entry's keys with its label: the
// cursor's keys key opens it, and Escape closes it with the cursor where
// it was.
async function keyOnSheet(page, acts, act, entries) {
  const step = `finding its key on the sheet with ${acts.cursor.keys.key}`;
  const before = await markedNow(page);
  await press(page, acts.cursor.keys.key);
  const sheet = await sheetNow(page);
  if (!sheet.open) departs(act, step, 'no <dialog data-ap-keys> opened');
  for (const { key, also = [], label } of entries) {
    const rows = sheet.rows.filter((r) => r.keys.includes(key));
    if (!rows.length) departs(act, step, `the sheet shows no row for ${key}`);
    const row = rows.find((r) => r.label === label);
    if (!row) {
      const read = rows.map((r) => `"${r.label}"`).join(' and ');
      departs(act, step, `the row of ${key} reads ${read}, where acts.json gives "${label}"`);
    }
    for (const other of also) {
      if (!row.keys.includes(other)) departs(act, step, `the row of ${key} shows no ${other}`);
    }
  }
  await press(page, acts.wait.cancel.key);
  if ((await sheetNow(page)).open) departs(act, step, `the sheet is still open after ${acts.wait.cancel.key}`);
  const after = await markedNow(page);
  if (JSON.stringify(after) !== JSON.stringify(before)) departs(act, step, `${named(after)} once the sheet closed`);
}

// The note's save in the note that shows.
const saveOf = '[data-ap-note] button:not([type="button"], [type="reset"])';

/**
 * The note: the sheet lists the note's keys; the note's key opens the
 * note under the marked paragraph, with its label and the focus in its
 * box, and its save names its key in its tooltip and shows it only while
 * ⌘ or Ctrl is held; its close key keeps the words as a draft through a
 * reload, and its save key submits the words and puts the cursor back on
 * the paragraph.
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
  await keyOnSheet(page, acts, act, [note, note.save]);
  if (at.kind === 'item') {
    await press(page, acts.cursor.into.key);
    at = await markedNow(page);
    if (at.kind !== 'paragraph') departs(act, `stepping into an item with ${acts.cursor.into.key}`, named(at));
  }
  await press(page, acts.cursor.next.key);
  at = await markedNow(page);
  if (at.count !== 1 || at.kind !== 'paragraph')
    departs(act, `marking a paragraph with ${acts.cursor.next.key}`, named(at));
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
  await keyOnControl(page, act, `the key of its ${note.save.label}`, saveOf, note.save.label, timeout);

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

// Each form of the page outside the answers, as it stands: whether it
// shows, its state and its fields' values.
const formsNow = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('form')]
      .filter((form) => !form.closest('[data-ap-answers]'))
      .map((form) => JSON.stringify([form.hidden, form.getAttribute('data-ap-state'), [...new FormData(form)]])),
  );

// The wait for a key as the page shows it: how many waits show, whether
// this one is in the answers, its lines in order, and its Cancel.
const waitNow = (page) =>
  page.evaluate(() => {
    const waits = [...document.querySelectorAll('[data-ap-wait]')].filter((w) => w.checkVisibility());
    const [wait] = waits;
    const cancel = wait?.querySelector('[data-ap-cancel]');
    return {
      count: waits.length,
      inAnswers: Boolean(wait?.closest('[data-ap-answers]')),
      lines: [...(wait?.querySelectorAll('[data-ap-line]') ?? [])].map((line) => [
        line.getAttribute('data-ap-line'),
        line.textContent.trim(),
      ]),
      cancel: cancel?.checkVisibility()
        ? { words: cancel.textContent.trim(), key: Boolean(cancel.querySelector('kbd')) }
        : null,
    };
  });

// The page's control for an act: whether it shows, its words but its key,
// and whether it holds its key in a <kbd>.
const controlNow = (page, name) =>
  page.evaluate((name) => {
    const control = document.querySelector(`[data-ap-review] [data-ap-act="${CSS.escape(name)}"]`);
    if (!control) return null;
    const words = [...control.childNodes]
      .filter((node) => !(node instanceof Element && node.matches('kbd')))
      .map((node) => node.textContent)
      .join('')
      .trim();
    return { shown: control.checkVisibility(), words, key: Boolean(control.querySelector('kbd')) };
  }, name);

// Checks that a wait's lines hold each expected line, in order, each with
// its words: a string, or a pattern.
function linesHold(act, step, lines, expected) {
  let from = 0;
  for (const [line, words, what] of expected) {
    const at = lines.findIndex(([name], i) => i >= from && name === line);
    if (at < 0) {
      const anywhere = lines.some(([name]) => name === line);
      departs(
        act,
        step,
        anywhere ? `its line "${line}", ${what}, is out of order` : `it shows no line "${line}", ${what}`,
      );
    }
    const shown = lines[at][1];
    if (words instanceof RegExp ? !words.test(shown) : shown !== words) {
      departs(act, step, `its line "${line}" reads "${shown}", where it should read ${what}`);
    }
    from = at + 1;
  }
}

// The test of an answer that a person's key signs: its key starts the
// wait, the wait shows its lines, and the act ends by Cancel or by a
// failure.
async function answer(act, page, { acts, key, end = 'cancel', timeout = 5000 }) {
  const entry = acts.acts[act];
  if (!key || !(key.kind in entry.waits)) {
    throw new Error(`${act}: its options: key.kind is one of ${Object.keys(entry.waits).join(', ')}`);
  }
  await loaded(page, act, timeout);
  const forms = await formsNow(page);

  // The page's control, with its label and its key.
  const finding = 'finding its control';
  const control = await controlNow(page, act);
  if (!control) departs(act, finding, `the page has no data-ap-act="${act}"`);
  if (!control.shown) departs(act, finding, `its control does not show`);
  if (control.words !== entry.label)
    departs(act, finding, `its control reads "${control.words}", where acts.json gives "${entry.label}"`);
  if (!control.key) departs(act, finding, `its control holds no <kbd> with its key`);

  // Its key in its control's tooltip, on the control while ⌘ or Ctrl is
  // held, and on the sheet, with Cancel's.
  const selector = `[data-ap-review] [data-ap-act="${act}"]`;
  await keyOnControl(page, act, 'the key of its control', selector, entry.label, timeout);
  await keyOnSheet(page, acts, act, [entry, acts.wait.cancel]);

  // Its key starts the wait, at the act and nowhere else.
  const starting = `starting the wait with ${entry.key}`;
  await press(page, entry.key);
  await waitFor(
    page,
    act,
    starting,
    () => [...document.querySelectorAll('[data-ap-wait]')].some((w) => w.checkVisibility()),
    async () => 'no wait for a key showed',
    timeout,
  );
  const wait = await waitNow(page);
  const waiting = 'the wait';
  if (wait.count !== 1) departs(act, waiting, `${wait.count} waits show`);
  if (!wait.inAnswers) departs(act, waiting, 'it shows outside the answers');
  const time = fill(acts.wait.left, { time: '\u0000' })
    .split('\u0000')
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('\\d+:\\d\\d');
  const touchless = key.touch === false;
  linesHold(act, waiting, wait.lines, [
    ['do', entry.waits[key.kind], `"${entry.waits[key.kind]}"`],
    ['key', key.name, `the key's name "${key.name}"`],
    ...(touchless ? [['untouched', acts.wait.untouched, `"${acts.wait.untouched}"`]] : []),
    ['left', new RegExp(`^${time}$`), `the time left, "${acts.wait.left}"`],
  ]);
  if (!touchless && wait.lines.some(([line]) => line === 'untouched')) {
    departs(act, waiting, `it shows "${acts.wait.untouched}" for a key that asks for a touch`);
  }
  if (!wait.cancel) departs(act, waiting, `it shows no ${acts.wait.cancel.label}`);
  if (!wait.cancel.words.startsWith(acts.wait.cancel.label)) {
    departs(act, waiting, `its Cancel reads "${wait.cancel.words}", where acts.json gives "${acts.wait.cancel.label}"`);
  }
  if (!wait.cancel.key) departs(act, waiting, `its ${acts.wait.cancel.label} holds no <kbd> with its key`);
  const cancel = acts.wait.cancel.label;
  await keyOnControl(page, act, `the key of its ${cancel}`, '[data-ap-wait] [data-ap-cancel]', cancel, timeout);

  if (end === 'cancel') {
    // Cancel's key ends the wait, the control shows again, and the page's
    // other forms are as they were.
    const cancelling = `cancelling with ${acts.wait.cancel.key}`;
    await press(page, acts.wait.cancel.key);
    await waitFor(
      page,
      act,
      cancelling,
      () => ![...document.querySelectorAll('[data-ap-wait]')].some((w) => w.checkVisibility()),
      async () => 'the wait still shows',
      timeout,
    );
    if (!(await controlNow(page, act))?.shown) departs(act, cancelling, 'its control does not show again');
    if (JSON.stringify(await formsNow(page)) !== JSON.stringify(forms)) {
      departs(act, cancelling, "the page's other forms are not as they were");
    }
    return;
  }

  // The failure: why, what to do next, then the program's own words.
  const { fails: cause, program } = end;
  if (!(cause in entry.fails))
    throw new Error(`${act}: its options: end.fails is one of ${Object.keys(entry.fails).join(', ')}`);
  const failing = `failing with ${cause}`;
  await waitFor(
    page,
    act,
    failing,
    () => Boolean(document.querySelector('[data-ap-wait] [data-ap-line="why"]')?.checkVisibility()),
    async () => 'the wait never showed why it failed',
    timeout,
  );
  const [why, next] = entry.fails[cause];
  const failed = await waitNow(page);
  linesHold(act, failing, failed.lines, [
    ['why', fill(why, { key: key.name }), `"${fill(why, { key: key.name })}"`],
    ['next', next, `"${next}"`],
    ['program', program, `the program's words "${program}"`],
  ]);
}

/**
 * The accept: its control names its key in its tooltip, shows it only
 * while ⌘ or Ctrl is held, and the sheet lists it; its key starts the wait
 * for the person's key, which shows what to do, the key's name and the
 * time left with Cancel, whose key shows as the control's does; and the
 * act ends by Cancel or by the failure the page is set to give.
 *
 * @param {import('playwright').Page} page a page loaded at a review
 * @param {{ acts: object, key: { kind: 'security-key' | 'passkey', name: string, touch?: boolean },
 *   end?: 'cancel' | { fails: string, program: string }, timeout?: number }} options
 */
export const accept = (page, options) => answer('accept', page, options);

/** The send back, as the accept's test proves the accept. */
export const sendBack = (page, options) => answer('send-back', page, options);

/** The drop, as the accept's test proves the accept. */
export const drop = (page, options) => answer('drop', page, options);

/**
 * The send of the notes: its control names its key in its tooltip, shows
 * it only while ⌘ or Ctrl is held, and the sheet lists it; its key,
 * outside a text field, activates the page's control for sending them.
 *
 * @param {import('playwright').Page} page a page loaded at a review
 * @param {{ acts: object, timeout?: number }} options
 */
export async function send(page, { acts, timeout = 5000 }) {
  const act = 'send';
  const entry = acts.acts.send;
  await loaded(page, act, timeout);

  const finding = 'finding its control';
  const control = await controlNow(page, act);
  if (!control) departs(act, finding, `the page has no data-ap-act="${act}"`);
  if (!control.shown) departs(act, finding, 'its control does not show');
  if (control.words !== entry.label)
    departs(act, finding, `its control reads "${control.words}", where acts.json gives "${entry.label}"`);
  if (!control.key) departs(act, finding, 'its control holds no <kbd> with its key');
  const selector = `[data-ap-review] [data-ap-act="${act}"]`;
  await keyOnControl(page, act, 'the key of its control', selector, entry.label, timeout);
  await keyOnSheet(page, acts, act, [entry]);

  // What the control does is kept in the tab, so a page that sends by a
  // plain POST shows it too.
  const sending = `sending with ${entry.key}`;
  await page.evaluate(() => {
    if (document.activeElement?.matches('input, textarea, select') || document.activeElement?.isContentEditable) {
      document.activeElement.blur();
    }
    sessionStorage.removeItem('ap-act-test:sent');
    document
      .querySelector('[data-ap-review] [data-ap-act="send"]')
      .addEventListener('click', () => sessionStorage.setItem('ap-act-test:sent', 'yes'), {
        capture: true,
        once: true,
      });
  });
  await press(page, entry.key);
  await waitFor(
    page,
    act,
    sending,
    () => sessionStorage.getItem('ap-act-test:sent') === 'yes',
    async () => "the page's control for sending the notes was not activated",
    timeout,
  );
  await page.evaluate(() => sessionStorage.removeItem('ap-act-test:sent'));
}

// How many items the review's list holds, and paragraphs an item or the
// review holds.
const counts = (page, item) =>
  page.evaluate((item) => {
    const review = document.querySelector('[data-ap-review]');
    const list = review.querySelector('[data-ap-list]');
    const scope = item == null ? review : list.querySelector(`[data-ap-item="${CSS.escape(item)}"]`);
    return {
      items: list?.querySelectorAll('[data-ap-item]').length ?? 0,
      paragraphs: scope.querySelectorAll('[data-ap-paragraph]').length,
    };
  }, item);

// The sheet of every key as the page shows it: whether it is open, and
// each row's keys and label.
const sheetNow = (page) =>
  page.evaluate(() => {
    const sheet = document.querySelector('dialog[data-ap-keys]');
    return {
      open: Boolean(sheet?.open),
      rows: [...(sheet?.querySelectorAll('dl > div') ?? [])].map((row) => ({
        keys: [...row.querySelectorAll('dt kbd')].map((kbd) => kbd.getAttribute('data-ap-key')),
        label: row.querySelector('dd')?.textContent.trim() ?? null,
      })),
    };
  });

/**
 * The cursor: up and down walk the paragraphs, or the items where the
 * page has a list, staying at either end; right and left step into an
 * item and back out, and do nothing on a page with no list; and the keys
 * key shows each key with its label, and Escape closes the sheet with the
 * cursor where it was.
 *
 * @param {import('playwright').Page} page a page loaded at a review
 * @param {{ acts: object, timeout?: number }} options
 */
export async function cursor(page, { acts, timeout = 5000 }) {
  const act = 'cursor';
  const { previous, next, into, out, keys } = acts.cursor;
  const start = await loaded(page, act, timeout);

  // Presses a key and checks what the cursor marks then.
  const where = (at) =>
    at.kind === 'item'
      ? `the item at ${at.place + 1}`
      : `the paragraph at ${at.place + 1}${at.item ? ` of "${at.item}"` : ''}`;
  async function step(key, what, want) {
    await press(page, key);
    const at = await markedNow(page);
    const ok =
      at.count === 1 &&
      at.kind === want.kind &&
      at.place === want.place &&
      (want.kind === 'item' || at.item === want.item);
    if (!ok)
      departs(
        act,
        `${what} with ${key}`,
        `${named(at)}${at.count === 1 ? ` at ${at.place + 1}` : ''}, where ${where(want)} should be`,
      );
  }

  // Up and down among siblings, by each of their keys, and staying at
  // either end.
  async function walk(kind, item, count) {
    const at = (place) => ({ kind, item, place });
    for (const [down, up] of [
      [next.key, previous.key],
      ...(next.also ?? []).map((key, i) => [key, previous.also?.[i] ?? previous.key]),
    ]) {
      if (count > 1) {
        await step(down, 'walking down', at(1));
        await step(up, 'walking up', at(0));
      }
    }
    await step(previous.key, 'walking up at the first', at(0));
    for (let place = 1; place < count; place += 1) await step(next.key, 'walking down', at(place));
    await step(next.key, 'walking down at the last', at(count - 1));
    for (let place = count - 2; place >= 0; place -= 1) await step(previous.key, 'walking up', at(place));
  }

  if (start.kind === 'item') {
    const { items } = await counts(page, null);
    await walk('item', start.item, items);
    const first = start;
    const { paragraphs } = await counts(page, first.item);
    for (const [inKey, outKey] of [
      [into.key, out.key],
      ...(into.also ?? []).map((key, i) => [key, out.also?.[i] ?? out.key]),
    ]) {
      await step(inKey, 'stepping into the item', { kind: 'paragraph', item: first.item, place: 0 });
      if (paragraphs > 1)
        await step(next.key, 'walking down in the item', { kind: 'paragraph', item: first.item, place: 1 });
      await step(outKey, 'stepping out to the list', { kind: 'item', place: 0 });
    }
  } else {
    const { paragraphs } = await counts(page, null);
    await walk('paragraph', null, paragraphs);
    for (const key of [into.key, ...(into.also ?? []), out.key, ...(out.also ?? [])]) {
      await step(key, 'a review with no list', { kind: 'paragraph', item: null, place: 0 });
    }
  }

  // The sheet shows each key with its label, and closes with the cursor
  // where it was.
  const before = await markedNow(page);
  const showing = `showing every key with ${keys.key}`;
  await press(page, keys.key);
  const sheet = await sheetNow(page);
  if (!sheet.open) departs(act, showing, 'no <dialog data-ap-keys> opened');
  const entries = [...Object.entries(acts.cursor), ...Object.entries(acts.acts)];
  for (const [name, { key, also = [], label }] of entries) {
    const row = sheet.rows.find((r) => r.keys.includes(key));
    if (!row) departs(act, showing, `the sheet shows no row for ${name}'s ${key}`);
    if (row.label !== label)
      departs(act, showing, `the row of ${key} reads "${row.label}", where acts.json gives "${label}"`);
    for (const other of also) {
      if (!row.keys.includes(other)) departs(act, showing, `the row of ${key} shows no ${other}`);
    }
  }
  const closing = `closing the sheet with ${acts.wait.cancel.key}`;
  await press(page, acts.wait.cancel.key);
  if ((await sheetNow(page)).open) departs(act, closing, 'the sheet is still open');
  const after = await markedNow(page);
  if (JSON.stringify(after) !== JSON.stringify(before))
    departs(act, closing, `${named(after)}, where the cursor was on ${where(before)}`);
}

/** Each act's test by its name in acts.json, and the cursor's. */
export const tests = { note, send, accept, 'send-back': sendBack, drop, cursor };
