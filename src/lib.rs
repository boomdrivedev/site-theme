//! The Boomdrive family's site theme as a tool serves it: the tokens, and
//! each act's look, words, keys and browser test, the same bytes the npm
//! package `@agentplot/site-theme` gives.
//!
//! A tool serves [`FILES`] side by side under one folder of its page, such
//! as `/theme/`, each by its name, since each file's relative import names
//! another of them: `acts.css` imports `./tokens.css`, and `review.js`
//! imports `./acts.json`. The page links `acts.css` and loads `review.js`
//! as a module. The family's faces are the npm package's alone, so a
//! tool's page draws in the tokens' fallback faces.

/// The `--ap-*` tokens: type, layout, ink and paper in both themes.
pub const TOKENS_CSS: &str = include_str!("tokens.css");

/// The look of each act, drawn from the markup a page writes and the
/// tokens alone; it imports `./tokens.css`.
pub const ACTS_CSS: &str = include_str!("acts.css");

/// Each act's label, key, fields and words in each state, the wait's
/// shared lines and the cursor's keys.
pub const ACTS_JSON: &str = include_str!("acts.json");

/// The keys of a review on a page drawn in HTML, an ES module that
/// imports `./acts.json`.
pub const REVIEW_JS: &str = include_str!("review.js");

/// The browser test of each act, which a page's own suite runs against
/// itself; it imports nothing.
pub const ACT_TESTS_JS: &str = include_str!("act-tests.js");

/// Each file, by the name a tool serves it under, with its text.
pub const FILES: &[(&str, &str)] = &[
    ("tokens.css", TOKENS_CSS),
    ("acts.css", ACTS_CSS),
    ("acts.json", ACTS_JSON),
    ("review.js", REVIEW_JS),
    ("act-tests.js", ACT_TESTS_JS),
];
