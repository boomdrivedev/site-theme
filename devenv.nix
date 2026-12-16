{ pkgs, ... }:

let
  # OpenSpec, which `bun run specs` and `bun run changes` validate with and
  # flume's change stages run: the release the family's kits pin, built as
  # nixpkgs builds its older one. Bump the version, then each hash from the
  # mismatch the build reports.
  openspecVersion = "1.14.3";
  openspec = pkgs.openspec.overrideAttrs (
    finalAttrs: _: {
      version = openspecVersion;
      src = pkgs.fetchFromGitHub {
        owner = "Fission-AI";
        repo = "OpenSpec";
        tag = "v${finalAttrs.version}";
        hash = "sha256-tdTX0nkDe/aNZgLckh6/B6BtoSb40w0Y5qzg+d1LjHU=";
      };
      pnpmDeps = pkgs.fetchPnpmDeps {
        inherit (finalAttrs) pname version src;
        pnpm = pkgs.pnpm_10;
        fetcherVersion = 3;
        hash = "sha256-fKm4sBdTDeQfIiE0k301jtRbiuJrBE7YIEBu8RZxuXI=";
      };
    }
  );

  # Biome, which formats and lints the package's TypeScript, JavaScript,
  # JSON and CSS by biome.json: nixpkgs' build, pinned by devenv.lock and
  # asserted to be the version biome.json's schema names, so every host
  # that runs a check runs the same.
  biome =
    assert pkgs.biome.version == "2.5.13";
    pkgs.biome;
in
{
  # Every tool the package and its demo run is declared here, never assumed
  # on the machine.
  packages = [
    pkgs.bun
    # The demo's screenshots: Playwright and the one browser it drives, from
    # Nix, the version package.json pins.
    pkgs.playwright-test
    # The specs and changes under openspec/: the release pinned above, never
    # the host's.
    openspec
    biome
  ];

  env.PLAYWRIGHT_BROWSERS_PATH = "${pkgs.playwright-driver.browsers-chromium}";

  # The crate (Cargo.toml), which `bun run crate` tests and packs: one Rust
  # release, by its exact version, from the rust-overlay input in
  # devenv.yaml, never the host's. Bump the version to one the locked
  # overlay holds (`devenv update rust-overlay` moves it).
  languages.rust = {
    enable = true;
    channel = "stable";
    version = "1.100.1";
    # rustfmt and clippy for the crate's format and lint.
    components = [
      "rustc"
      "cargo"
      "rust-std"
      "rustfmt"
      "clippy"
    ];
  };

  scripts = {
    # The demo at http://localhost:4321/site-theme/.
    demo.exec = ''
      bun run demo
    '';
    # Build the demo, serve it and write the screenshots to $1 (default
    # demo/shots): each width, each theme, and frames of the loop.
    shots.exec = ''
      bun run demo:build && bun run shots "''${1:-demo/shots}"
    '';
  };

  enterShell = ''
    [ -d node_modules ] || bun install --frozen-lockfile 2>/dev/null || bun install
  '';
}
