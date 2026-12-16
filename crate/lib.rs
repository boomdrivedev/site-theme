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
pub const TOKENS_CSS: &str = include_str!("../src/tokens.css");

/// The look of each act, drawn from the markup a page writes and the
/// tokens alone; it imports `./tokens.css`.
pub const ACTS_CSS: &str = include_str!("../src/acts.css");

/// Each act's label, key, fields and words in each state, the wait's
/// shared lines and the cursor's keys.
pub const ACTS_JSON: &str = include_str!("../src/acts.json");

/// The keys of a review on a page drawn in HTML, an ES module that
/// imports `./acts.json`.
pub const REVIEW_JS: &str = include_str!("../src/review.js");

/// The browser test of each act, which a page's own suite runs against
/// itself; it imports nothing.
pub const ACT_TESTS_JS: &str = include_str!("../src/act-tests.js");

/// Each file, by the name a tool serves it under, with its text.
pub const FILES: &[(&str, &str)] = &[
    ("tokens.css", TOKENS_CSS),
    ("acts.css", ACTS_CSS),
    ("acts.json", ACTS_JSON),
    ("review.js", REVIEW_JS),
    ("act-tests.js", ACT_TESTS_JS),
];

#[cfg(test)]
mod tests {
    use super::FILES;
    use std::collections::BTreeSet;
    use std::path::Path;
    use std::process::Command;

    const ROOT: &str = env!("CARGO_MANIFEST_DIR");

    fn tree(path: &str) -> String {
        std::fs::read_to_string(Path::new(ROOT).join(path))
            .unwrap_or_else(|e| panic!("{path}: {e}"))
    }

    // The text with its comments blanked: CSS's and JavaScript's block
    // comments, and JavaScript's line comments that start a line.
    fn uncommented(text: &str) -> String {
        let mut out = String::with_capacity(text.len());
        let mut rest = text;
        while let Some(start) = rest.find("/*") {
            out.push_str(&rest[..start]);
            rest = rest[start..]
                .find("*/")
                .map_or("", |end| &rest[start + end + 2..]);
        }
        out.push_str(rest);
        out.lines()
            .filter(|line| !line.trim_start().starts_with("//"))
            .collect::<Vec<_>>()
            .join("\n")
    }

    // Each module a file imports: the quoted name after `import`, `from`,
    // `@import`, `import(` or `url(`.
    fn imports(text: &str) -> Vec<String> {
        let text = uncommented(text);
        let mut found = Vec::new();
        for keyword in ["import", "from"] {
            let mut at = 0;
            while let Some(i) = text[at..].find(keyword) {
                let start = at + i;
                at = start + keyword.len();
                let before = text[..start].chars().next_back();
                if before.is_some_and(|c| c.is_alphanumeric() || c == '_' || c == '.') {
                    continue;
                }
                let mut after = text[at..].trim_start();
                after = after
                    .strip_prefix('(')
                    .or_else(|| after.strip_prefix("url("))
                    .unwrap_or(after)
                    .trim_start();
                let Some(quote) = after.chars().next().filter(|c| *c == '\'' || *c == '"') else {
                    continue;
                };
                if let Some(end) = after[1..].find(quote) {
                    found.push(after[1..1 + end].to_string());
                }
            }
        }
        found
    }

    // The value of `key` in a manifest's section, as written.
    fn field(manifest: &str, section: &str, key: &str) -> Option<String> {
        let mut current = "";
        for line in manifest.lines().map(str::trim) {
            if line.starts_with('[') {
                current = line;
            } else if current == section
                && let Some((k, v)) = line.split_once('=')
                && k.trim() == key
            {
                return Some(v.trim().to_string());
            }
        }
        None
    }

    #[test]
    fn each_file_as_the_tree_holds_it() {
        let names: Vec<_> = FILES.iter().map(|(name, _)| *name).collect();
        assert_eq!(
            names,
            [
                "tokens.css",
                "acts.css",
                "acts.json",
                "review.js",
                "act-tests.js"
            ]
        );
        assert_eq!(
            names.iter().collect::<BTreeSet<_>>().len(),
            names.len(),
            "a file is named twice"
        );
        for (name, text) in FILES {
            assert!(
                *text == tree(&format!("src/{name}")),
                "{name} differs from src/{name}"
            );
        }
    }

    #[test]
    fn each_import_resolves_among_the_crates_files() {
        let names: BTreeSet<_> = FILES.iter().map(|(name, _)| *name).collect();
        let mut every = Vec::new();
        for (name, text) in FILES {
            for import in imports(text) {
                let file = import
                    .strip_prefix("./")
                    .unwrap_or_else(|| panic!("{name} imports {import}, which is not beside it"));
                assert!(
                    names.contains(file),
                    "{name} imports {import}, which the crate does not give"
                );
                every.push((*name, import));
            }
        }
        assert!(
            every.contains(&("acts.css", "./tokens.css".to_string())),
            "{every:?}"
        );
        assert!(
            every.contains(&("review.js", "./acts.json".to_string())),
            "{every:?}"
        );
        assert!(
            !every.iter().any(|(name, _)| *name == "act-tests.js"),
            "act-tests.js imports: {every:?}"
        );
    }

    #[test]
    fn the_manifest() {
        let manifest = tree("Cargo.toml");
        assert_eq!(
            field(&manifest, "[package]", "name").as_deref(),
            Some("\"site-theme\"")
        );
        assert_eq!(
            field(&manifest, "[package]", "version"),
            None,
            "the manifest names a version"
        );
        assert_eq!(
            field(&manifest, "[package]", "license").as_deref(),
            Some("\"MIT OR Apache-2.0\"")
        );
        for line in manifest
            .lines()
            .map(str::trim)
            .filter(|l| l.starts_with('['))
        {
            assert!(!line.contains("dependencies"), "the manifest has {line}");
        }
        let lock = tree("Cargo.lock");
        let names: Vec<_> = lock
            .lines()
            .filter_map(|line| line.trim().strip_prefix("name = "))
            .collect();
        assert_eq!(names, ["\"site-theme\""], "the lock names another package");
        assert_eq!(lock.matches("[[package]]").count(), 1);
    }

    #[test]
    fn the_packed_crate() {
        let cargo = std::env::var("CARGO").unwrap_or_else(|_| "cargo".into());
        let output = Command::new(cargo)
            .args(["package", "--list", "--locked", "--allow-dirty"])
            .current_dir(ROOT)
            .output()
            .expect("cargo package --list");
        assert!(
            output.status.success(),
            "{}",
            String::from_utf8_lossy(&output.stderr)
        );
        // Cargo writes its own records into every package: the manifest as
        // written, the lock, and where in Git it was packed.
        let cargos = ["Cargo.toml.orig", "Cargo.lock", ".cargo_vcs_info.json"];
        let listed: BTreeSet<_> = String::from_utf8(output.stdout)
            .unwrap()
            .lines()
            .map(str::to_string)
            .filter(|file| !cargos.contains(&file.as_str()))
            .collect();
        let mut expected: BTreeSet<_> = FILES
            .iter()
            .map(|(name, _)| format!("src/{name}"))
            .collect();
        expected.extend(
            [
                "crate/lib.rs",
                "Cargo.toml",
                "README.md",
                "LICENSE-MIT",
                "LICENSE-APACHE",
            ]
            .map(String::from),
        );
        assert_eq!(listed, expected);
    }
}
