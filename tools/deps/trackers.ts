// Finds advertising and tracking libraries in a dependency tree, so that CI
// keeps them out of the learner app (SYS-154, SWR-APP-140).

/** One entry of the deny list. A name that ends in "/*" covers a whole scope. */
export interface DenylistEntry {
  readonly name: string;
  readonly reason: string;
}

/** A package in the tree that `pnpm list --json --depth Infinity` prints. */
export interface DependencyNode {
  readonly version?: string;
  readonly dependencies?: Readonly<Record<string, DependencyNode>>;
  readonly devDependencies?: Readonly<Record<string, DependencyNode>>;
  readonly optionalDependencies?: Readonly<Record<string, DependencyNode>>;
}

/** A workspace project at the root of the tree. */
export interface ProjectNode extends DependencyNode {
  readonly name: string;
}

export interface Finding {
  readonly name: string;
  readonly version: string;
  readonly reason: string;
  /** The package names from the project to the finding, both included. */
  readonly path: readonly string[];
}

const dependencyFields = ['dependencies', 'devDependencies', 'optionalDependencies'] as const;

/** Reads the deny list file and rejects entries without a name or a reason. */
export function parseDenylist(json: unknown): DenylistEntry[] {
  if (!isRecord(json) || !Array.isArray(json['packages'])) {
    throw new Error('the deny list needs a "packages" array');
  }
  return json['packages'].map((item: unknown, index): DenylistEntry => {
    if (!isRecord(item) || !isText(item['name']) || !isText(item['reason'])) {
      throw new Error(`deny list entry ${String(index)} needs a non-empty "name" and "reason"`);
    }
    return { name: item['name'], reason: item['reason'] };
  });
}

/** Returns the deny list entry that covers the package, if any. */
export function matchEntry(
  denylist: readonly DenylistEntry[],
  packageName: string,
): DenylistEntry | undefined {
  return denylist.find((entry) =>
    entry.name.endsWith('/*')
      ? packageName.startsWith(entry.name.slice(0, -1))
      : entry.name === packageName,
  );
}

/**
 * Walks the whole tree, transitive dependencies included, and reports each
 * listed package version once, with the first path that leads to it.
 */
export function findTrackers(project: ProjectNode, denylist: readonly DenylistEntry[]): Finding[] {
  const findings: Finding[] = [];
  const reported = new Set<string>();
  const walked = new Set<string>();

  const walk = (node: DependencyNode, path: readonly string[]): void => {
    for (const field of dependencyFields) {
      for (const [name, child] of Object.entries(node[field] ?? {})) {
        const version = child.version ?? 'unknown';
        const key = `${name}@${version}`;
        const childPath = [...path, name];
        const entry = matchEntry(denylist, name);
        if (entry !== undefined && !reported.has(key)) {
          reported.add(key);
          findings.push({ name, version, reason: entry.reason, path: childPath });
        }
        // pnpm prints a repeated subtree once and marks the others as
        // deduped without children, so only subtrees with children are walked.
        if (!walked.has(key) && hasChildren(child)) {
          walked.add(key);
          walk(child, childPath);
        }
      }
    }
  };

  walk(project, [project.name]);
  return findings;
}

function hasChildren(node: DependencyNode): boolean {
  return dependencyFields.some((field) => Object.keys(node[field] ?? {}).length > 0);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}
