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
import acts from './acts.json' with { type: 'json' };

// The name of the key an event gives, as acts.json writes it: Mod+ and the
// key, where Command or Control is held.
const nameOf = (event) => (event.metaKey || event.ctrlKey ? `Mod+${event.key}` : event.key);

// Each key a review takes outside a text field, with the move of the
// cursor it makes.
const outside = new Map();
for (const [move, { key, also = [] }] of Object.entries(acts.cursor)) {
  for (const name of [key, ...also]) outside.set(name, { move });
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

function onKey(event) {
  if (event.defaultPrevented || event.isComposing || event.altKey) return;
  if (inText(event.target)) return;
  if (!marked?.isConnected) mark(first(), { focus: false });
  const taken = outside.get(nameOf(event));
  if (!taken) return;
  // Enter and Space on a control are the control's own.
  if ((event.key === 'Enter' || event.key === ' ') && event.target.closest?.('button, a[href], summary')) return;
  const move = moves[taken.move];
  if (move?.()) event.preventDefault();
}

function start() {
  review = document.querySelector('[data-ap-review]');
  if (!review) return false;
  mark(first(), { focus: false });
  document.addEventListener('keydown', onKey);
  return true;
}

if (!start()) document.addEventListener('DOMContentLoaded', start, { once: true });
