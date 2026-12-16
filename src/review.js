// The keys of a review on a page that a tool draws in HTML: one cursor
// walks the review's paragraphs, and its items where it has a list,
// stepping into an item and back out to the list
// (one-cursor-walks-a-review-by-keys-on-every-page).
//
// A page loads it as it is, with no build step, served beside acts.json:
//
//   <script type="module" src="/theme/review.js"></script>
//
// It reads every key from acts.json, so a key changed there changes here
// with no change to this file. It finds the review by data-ap-review, and
// writes aria-current="true" on the paragraph or item the cursor marks;
// the README's table gives the markup a page writes. It takes a key only
// while the focus is outside a text field, and none held with Alt, or
// with Command or Control but those acts.json binds with Mod+.
//
// A note is on the whole paragraph the cursor marks: the note's key opens
// the page's note form under it, and in its box the note's save key
// submits the form to the page's own handler, and its close key closes
// the box and keeps the words on the paragraph as a draft, through a
// reload and through closing the tab, until the page marks the note saved
// or its notes sent (no-page-loses-what-a-person-has-typed). It never
// reloads, redraws or navigates the page.
//
// Each other act's key clicks the page's own control for it,
// data-ap-act="<act>", and the page does the act and asks for the touch
// (a-note-takes-no-touch-and-the-end-of-a-round-takes-one); a key whose
// control the page lacks, or hides, does nothing. While a wait for a key
// shows, the wait's cancel key clicks its data-ap-cancel, and the page
// ends what it started for the act.
//
// The cursor's keys key shows a sheet of every key, <dialog data-ap-keys>,
// each with its label from acts.json; Escape closes it, and the cursor is
// where it was.
//
// A control's key is found in three places: the control's tooltip names
// it, as "Accept · y", the sheet lists it, and the control shows it only
// while the person holds ⌘ or Ctrl, when the script marks the page's root
// data-ap-mod (every-move-has-a-key-shown-on-its-control).
import acts from './acts.json' with { type: 'json' };

// The name of the key an event gives, as acts.json writes it: Mod+ and the
// key, where Command or Control is held.
const nameOf = (event) => (event.metaKey || event.ctrlKey ? `Mod+${event.key}` : event.key);

// Each key a review takes outside a text field, with the move of the
// cursor it makes or the act it does.
const outside = new Map();
for (const [move, { key, also = [] }] of Object.entries(acts.cursor)) {
  for (const name of [key, ...also]) outside.set(name, { move });
}
for (const [act, { key, also = [] }] of Object.entries(acts.acts)) {
  for (const name of [key, ...also]) outside.set(name, { act });
}

// Whether the focus is in a text field, where the review takes no key.
const inText = (target) =>
  target instanceof Element && (target.matches('input, textarea, select') || target.isContentEditable);

let review;
let marked;

const paragraphs = (scope) => [...scope.querySelectorAll('[data-ap-paragraph]')];
const list = () => review.querySelector('[data-ap-list]');
const items = () => [...(list()?.querySelectorAll('[data-ap-item]') ?? [])];
const isItem = (element) => element.matches('[data-ap-item]');

// What the cursor starts on: the first item where the review has a list,
// its first paragraph where it has none.
const first = () => (list() ? items()[0] : paragraphs(review)[0]);

// The items or paragraphs the marked one walks among: the list's items,
// the paragraphs of one item, or the review's paragraphs.
const siblings = (element) =>
  isItem(element) ? items() : paragraphs((list() && element.closest('[data-ap-item]')) || review);

// A paragraph's note form, and a note form's paragraph: the one of the
// same number in the same item, or in the review.
const scopeOf = (element) => (list() && element.closest('[data-ap-item]')) || review;
const noteOf = (paragraph) =>
  scopeOf(paragraph).querySelector(`[data-ap-note="${CSS.escape(paragraph.dataset.apParagraph)}"]`);
const paragraphOf = (note) => scopeOf(note).querySelector(`[data-ap-paragraph="${CSS.escape(note.dataset.apNote)}"]`);
const boxOf = (note) => note.querySelector('textarea[name="words"]') ?? note.querySelector('textarea');

// A paragraph's draft, kept in the browser's local storage under
// ap-draft:<path>:<item>:<n>, so it outlives the tab. Storage that the
// browser refuses keeps no draft, and the page works on without it.
const draftKey = (paragraph) =>
  `ap-draft:${location.pathname}:${paragraph.closest('[data-ap-item]')?.dataset.apItem ?? ''}:${paragraph.dataset.apParagraph}`;
const drafts = {
  read(paragraph) {
    try {
      return localStorage.getItem(draftKey(paragraph));
    } catch {
      return null;
    }
  },
  write(paragraph, words) {
    try {
      if (words.trim()) localStorage.setItem(draftKey(paragraph), words);
      else localStorage.removeItem(draftKey(paragraph));
    } catch {}
  },
};

// Shows a paragraph's draft mark where its note holds words not saved.
const showDraft = (paragraph, words) => paragraph.toggleAttribute('data-ap-draft', Boolean(words?.trim()));

// Whether the page marks its control for sending the notes sent.
const isSent = (element) => element.matches('[data-ap-act="send"]') && element.getAttribute('data-ap-state') === 'sent';

// Once the page has sent its notes, no paragraph of it keeps a draft.
function dropDrafts() {
  for (const paragraph of paragraphs(review)) {
    drafts.write(paragraph, '');
    showDraft(paragraph, '');
  }
}

// Marks one paragraph or item, and moves the focus and the view to it.
function mark(element, { focus = true } = {}) {
  if (!element) return;
  marked?.removeAttribute('aria-current');
  marked = element;
  element.setAttribute('aria-current', 'true');
  if (!focus) return;
  if (!element.hasAttribute('tabindex')) element.tabIndex = -1;
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: 'nearest' });
}

// One step among the marked one's siblings; at either end it stays.
function step(by) {
  const all = siblings(marked);
  const at = all.indexOf(marked);
  mark(all[Math.min(Math.max(at + by, 0), all.length - 1)]);
  return true;
}

// Each move of the cursor, answering whether it took the key: into and
// out take none on a review with no list.
const moves = {
  keys: () => showKeys(),
  previous: () => step(-1),
  next: () => step(1),
  into() {
    if (!isItem(marked)) return false;
    mark(paragraphs(marked)[0]);
    return true;
  },
  out() {
    const item = !isItem(marked) && list() && marked.closest('[data-ap-item]');
    if (!item) return false;
    mark(item);
    return true;
  },
};

// Opens the marked paragraph's note with the focus in its box, ready to
// type or to take a dictation program's words. It selects no words: the
// note is on the whole paragraph.
function openNote() {
  const note = !isItem(marked) && noteOf(marked);
  const box = note && boxOf(note);
  if (!box) return false;
  note.hidden = false;
  box.focus();
  box.setSelectionRange(box.value.length, box.value.length);
  return true;
}

// Submits a note to the page's own handler, keeping its words until the
// page marks it saved, then closes its box.
function saveNote(note, box) {
  const paragraph = paragraphOf(note);
  if (paragraph) drafts.write(paragraph, box.value);
  note.requestSubmit();
  closeBox(note, paragraph);
}

// Closes a note's box, keeping its words on the paragraph as a draft.
function keepNote(note, box) {
  const paragraph = paragraphOf(note);
  if (paragraph) {
    drafts.write(paragraph, box.value);
    showDraft(paragraph, box.value);
  }
  closeBox(note, paragraph);
}

function closeBox(note, paragraph) {
  note.hidden = true;
  mark(paragraph);
}

// Once the page marks a note saved, its draft is gone, and once it marks
// its notes sent, every draft of it is; once it marks a note failed, its
// words stay on the paragraph as a draft.
function onState(records) {
  for (const { target } of records) {
    if (!(target instanceof Element)) continue;
    if (isSent(target)) dropDrafts();
    if (!target.matches('[data-ap-note]')) continue;
    const paragraph = paragraphOf(target);
    const box = boxOf(target);
    if (!paragraph || !box) continue;
    const state = target.getAttribute('data-ap-state');
    if (state === 'saved') {
      drafts.write(paragraph, '');
      showDraft(paragraph, '');
    } else if (state === 'failed') {
      showDraft(paragraph, box.value);
    }
  }
}

// Puts each draft the browser kept back in its note's box, and its mark on
// its paragraph, but a draft the page has since saved; a page drawn with
// its notes sent keeps none.
function restoreDrafts() {
  const send = review.querySelector('[data-ap-act="send"]');
  if (send && isSent(send)) return dropDrafts();
  for (const note of review.querySelectorAll('[data-ap-note]')) {
    const paragraph = paragraphOf(note);
    const box = boxOf(note);
    const words = paragraph && box && drafts.read(paragraph);
    if (!words) continue;
    if (note.getAttribute('data-ap-state') === 'saved' && box.value === words) {
      drafts.write(paragraph, '');
      continue;
    }
    box.value = words;
    showDraft(paragraph, words);
  }
}

// Whether a control is drawn on the page, and not hidden.
const shown = (element) =>
  Boolean(element) && (element.checkVisibility ? element.checkVisibility() : !element.closest('[hidden]'));

// Clicks the page's control for an act, where it shows one.
function act(name) {
  const control = review.querySelector(`[data-ap-act="${CSS.escape(name)}"]`);
  if (!shown(control)) return false;
  control.click();
  return true;
}

// Clicks the Cancel of a wait for a key that shows.
function cancelWait() {
  const cancel = [...review.querySelectorAll('[data-ap-wait] [data-ap-cancel]')].find(shown);
  if (!cancel) return false;
  cancel.click();
  return true;
}

// A key's name as the sheet shows it: esc, ↵, an arrow, ⌘ or ctrl for Mod.
const glyphs = {
  Enter: '↵',
  Escape: 'esc',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  ' ': 'space',
};
const mac = /Mac|iPhone|iPad/.test(navigator.platform);
const keyName = (key) =>
  key.startsWith('Mod+') ? `${mac ? '⌘' : 'ctrl '}${keyName(key.slice(4))}` : (glyphs[key] ?? key);

// Each control of the acts, with its entry in acts.json: an act's
// control, a wait's Cancel, and a note's save.
const controls = [
  ['[data-ap-act]', (control) => Object.hasOwn(acts.acts, control.dataset.apAct) && acts.acts[control.dataset.apAct]],
  ['[data-ap-cancel]', () => acts.wait.cancel],
  ['[data-ap-note] button:not([type="button"], [type="reset"])', () => acts.acts.note.save],
];

// Gives each control its tooltip, its label and its key, as "Accept · y":
// the key as the control's <kbd> names it, or as the sheet does where it
// holds none. A tooltip the page writes itself is kept.
function nameKeys() {
  for (const [selector, entryOf] of controls) {
    for (const control of review.querySelectorAll(selector)) {
      const entry = entryOf(control);
      if (!entry || control.hasAttribute('title')) continue;
      const key = control.querySelector('kbd')?.textContent.trim() || keyName(entry.key);
      control.setAttribute('title', `${entry.label} · ${key}`);
    }
  }
}

// While the person holds ⌘ or Ctrl, the page's root carries data-ap-mod,
// and acts.css shows each control's key; it is gone once they let go, or
// once the page loses the focus, where no key goes up.
const hold = (held) => document.documentElement.toggleAttribute('data-ap-mod', held);
const onModifier = (event) => hold(event.metaKey || event.ctrlKey);

function element(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

// A list of keys, each row its keys and its label.
const keyList = (rows) =>
  element(
    'dl',
    {},
    ...rows.map(({ key, also = [], label }) =>
      element(
        'div',
        {},
        element('dt', {}, ...[key, ...also].map((name) => element('kbd', { 'data-ap-key': name }, keyName(name)))),
        element('dd', {}, label),
      ),
    ),
  );

// The sheet of every key the review takes: the cursor's, each act's and
// the wait's Cancel, then the keys of a note's box. Drawn once, in the
// review, and shown as a modal dialog.
let sheet;
function showKeys() {
  if (!sheet?.isConnected) {
    const { note } = acts.acts;
    sheet = element(
      'dialog',
      { 'data-ap-keys': '', 'aria-label': acts.cursor.keys.label },
      element('h2', {}, acts.cursor.keys.label),
      keyList([...Object.values(acts.cursor), ...Object.values(acts.acts), acts.wait.cancel]),
      element('h3', {}, note.label),
      keyList([note.save, { key: note.close.key, label: note.close.words }]),
    );
    sheet.addEventListener('close', () => marked?.focus({ preventScroll: true }));
    review.append(sheet);
  }
  sheet.showModal();
  return true;
}

// While the sheet shows, its key closes it, Escape closes it as a dialog
// closes, and no other key moves the cursor or does an act.
function onSheetKey(event, name) {
  if (name !== acts.cursor.keys.key) return;
  event.preventDefault();
  sheet.close();
}

// What each act's key does: the note's opens it, and every other act's
// clicks the page's control.
const doers = Object.fromEntries(Object.keys(acts.acts).map((name) => [name, () => act(name)]));
doers.note = openNote;

// The keys of a note's box: its save key and its close key.
function onBoxKey(event, name) {
  const note = event.target.closest('[data-ap-note]');
  if (!note || event.target !== boxOf(note)) return;
  if (name === acts.acts.note.save.key) {
    event.preventDefault();
    saveNote(note, event.target);
  } else if (name === acts.acts.note.close.key) {
    event.preventDefault();
    keepNote(note, event.target);
  }
}

function onKey(event) {
  if (event.defaultPrevented || event.isComposing || event.altKey) return;
  const name = nameOf(event);
  if (sheet?.open) return onSheetKey(event, name);
  if (inText(event.target)) return onBoxKey(event, name);
  if (!marked?.isConnected) mark(first(), { focus: false });
  if (name === acts.wait.cancel.key && cancelWait()) return event.preventDefault();
  const taken = outside.get(name);
  if (!taken) return;
  // Enter and Space on a control are the control's own.
  if ((name === 'Enter' || name === ' ') && event.target.closest?.('button, a[href], summary')) return;
  const doer = taken.move ? moves[taken.move] : doers[taken.act];
  if (doer?.()) event.preventDefault();
}

function start() {
  review = document.querySelector('[data-ap-review]');
  if (!review) return false;
  mark(first(), { focus: false });
  restoreDrafts();
  nameKeys();
  new MutationObserver(onState).observe(review, { subtree: true, attributeFilter: ['data-ap-state'] });
  new MutationObserver(nameKeys).observe(review, { subtree: true, childList: true });
  document.addEventListener('keydown', onKey);
  window.addEventListener('keydown', onModifier, { capture: true });
  window.addEventListener('keyup', onModifier, { capture: true });
  window.addEventListener('blur', () => hold(false));
  return true;
}

if (!start()) document.addEventListener('DOMContentLoaded', start, { once: true });
