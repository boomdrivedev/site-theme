// The gate's read of each dependency's licence
// (a-tools-dependencies-leave-its-license-free): every package that bun
// has installed from bun.lock, the theme's own dependencies, the demo's
// and theirs alike, is read from its package.json against the list in
// licenses.toml. A package fails when it names no licence, or when no
// licence it may be taken under is one that list allows it. It reads the
// installed tree and nothing from the network, so a package that bun
// installs only on another host is read on that host.
//
//   bun run scripts/licenses.ts [root]

import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

export type Policy = {
  allow: string[];
  exceptions: { package: string; allow: string[] }[];
};

export type Package = { name: string; version: string; license: string | null };

export type Failure = { pkg: string; license: string | null; why: string };

// An SPDX licence expression, as package.json's `license` holds it.
type Expr = { op: 'id'; id: string } | { op: 'and' | 'or'; left: Expr; right: Expr };

// Parses an SPDX expression: identifiers joined by AND and OR, AND binding
// tighter, with parentheses. `<id> WITH <exception>` reads as <id>, since an
// exception only adds permissions, and `<id>+` as <id>. It returns null for
// what it cannot read, which the check fails as no licence.
export function parse(text: string): Expr | null {
  const tokens = text.match(/\(|\)|[^\s()]+/g) ?? [];
  let at = 0;
  const peek = () => tokens[at]?.toUpperCase();
  const expr = (): Expr | null => {
    let left = term();
    while (left && peek() === 'OR') {
      at++;
      const right = term();
      left = right && { op: 'or', left, right };
    }
    return left;
  };
  const term = (): Expr | null => {
    let left = atom();
    while (left && peek() === 'AND') {
      at++;
      const right = atom();
      left = right && { op: 'and', left, right };
    }
    return left;
  };
  const atom = (): Expr | null => {
    const token = tokens[at++];
    if (token === undefined) return null;
    if (token === '(') {
      const inner = expr();
      return tokens[at++] === ')' ? inner : null;
    }
    if (token === ')' || ['AND', 'OR', 'WITH'].includes(token.toUpperCase())) return null;
    if (peek() === 'WITH') {
      at++;
      if (tokens[at++] === undefined) return null;
    }
    return { op: 'id', id: token.replace(/\+$/, '') };
  };
  const result = expr();
  return result && at === tokens.length ? result : null;
}

// Whether the expression lets the package be taken under licences that
// `allowed` holds: one side of an OR, both sides of an AND.
export function permits(expr: Expr, allowed: (id: string) => boolean): boolean {
  switch (expr.op) {
    case 'id':
      return allowed(expr.id);
    case 'or':
      return permits(expr.left, allowed) || permits(expr.right, allowed);
    case 'and':
      return permits(expr.left, allowed) && permits(expr.right, allowed);
  }
}

// The licence a package.json names: `license` as an SPDX expression, or the
// older `license: { type }` and `licenses: [{ type }]`, the last read as an
// OR of its entries. Null where it names none.
export function licenseOf(manifest: Record<string, unknown>): string | null {
  const typeOf = (value: unknown) =>
    typeof value === 'string'
      ? value
      : value && typeof value === 'object' && typeof (value as { type?: unknown }).type === 'string'
        ? (value as { type: string }).type
        : null;
  const license = typeOf(manifest.license);
  if (license) return license;
  if (Array.isArray(manifest.licenses)) {
    const each = manifest.licenses.map(typeOf);
    if (each.length > 0 && each.every((type) => type)) return `(${each.join(') OR (')})`;
  }
  return null;
}

// Each package installed under root's node_modules: the hoisted tree, each
// package's own node_modules, and bun's isolated store in node_modules/.bun.
export function installed(root: string): Package[] {
  const seen = new Set<string>();
  const found: Package[] = [];
  const visit = (dir: string) => {
    const manifest = join(dir, 'package.json');
    if (!existsSync(manifest)) return;
    const real = realpathSync(dir);
    if (seen.has(real)) return;
    seen.add(real);
    const json = JSON.parse(readFileSync(manifest, 'utf8'));
    found.push({ name: json.name, version: json.version, license: licenseOf(json) });
    walk(join(dir, 'node_modules'));
  };
  const walk = (modules: string) => {
    if (!existsSync(modules)) return;
    for (const entry of readdirSync(modules)) {
      const path = join(modules, entry);
      if (entry === '.bun') {
        for (const stored of readdirSync(path)) walk(join(path, stored, 'node_modules'));
      } else if (entry.startsWith('@')) {
        for (const scoped of readdirSync(path)) visit(join(path, scoped));
      } else if (!entry.startsWith('.')) {
        visit(path);
      }
    }
  };
  walk(join(root, 'node_modules'));
  return found;
}

const names = (pattern: string, name: string) =>
  pattern.endsWith('*') ? name.startsWith(pattern.slice(0, -1)) : name === pattern;

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// The packages whose licence would bind the theme's, and the exceptions
// that named no installed package.
export function check(root: string, policy: Policy): { packages: number; failures: Failure[]; unused: string[] } {
  const failures: Failure[] = [];
  if (!existsSync(join(root, 'node_modules'))) {
    return {
      packages: 0,
      failures: [{ pkg: root, license: null, why: 'has no node_modules: run bun install first' }],
      unused: [],
    };
  }
  const packages = installed(root);
  const own = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  for (const name of Object.keys({ ...own.dependencies, ...own.devDependencies })) {
    if (!packages.some((p) => p.name === name)) {
      failures.push({ pkg: name, license: null, why: 'is a dependency in package.json, and bun has not installed it' });
    }
  }
  const used = new Set<string>();
  for (const p of packages) {
    const pkg = `${p.name}@${p.version}`;
    const expr = p.license === null ? null : parse(p.license);
    if (expr === null) {
      failures.push({ pkg, license: p.license, why: 'names no licence that the check can read' });
      continue;
    }
    const listed = (id: string) => policy.allow.some((a) => same(a, id));
    if (permits(expr, listed)) continue;
    const excepted = policy.exceptions.filter((e) => names(e.package, p.name));
    if (permits(expr, (id) => listed(id) || excepted.some((e) => e.allow.some((a) => same(a, id))))) {
      for (const e of excepted) used.add(e.package);
    } else {
      failures.push({ pkg, license: p.license, why: 'has no licence that licenses.toml allows it' });
    }
  }
  const unused = policy.exceptions.map((e) => e.package).filter((name) => !used.has(name));
  return { packages: packages.length, failures, unused };
}

if (import.meta.main) {
  const root = process.argv[2] ?? '.';
  const policy = Bun.TOML.parse(readFileSync(join(root, 'licenses.toml'), 'utf8')) as Policy;
  policy.exceptions ??= [];
  const { packages, failures, unused } = check(root, policy);
  for (const name of unused) {
    console.warn(
      `licenses: the exception for ${name} allows no installed package a licence; remove it if no host needs it`,
    );
  }
  if (failures.length > 0) {
    for (const f of failures) console.error(`licenses: ${f.pkg} (${f.license ?? 'no licence'}) ${f.why}`);
    console.error(
      `licenses: ${failures.length} of ${packages} packages would bind the theme's licence, MIT OR Apache-2.0`,
    );
    process.exit(1);
  }
  console.log(`licenses: each of ${packages} packages leaves the theme free to be MIT OR Apache-2.0`);
}
