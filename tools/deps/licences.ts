// Checks that every package that ships to users has a licence on the
// allow-list in section 12 of the process handbook.
import { isRecord, isText } from './guards.ts';

/** A licence outside the allow-list that the PO approved for one package. */
export interface LicenceException {
  readonly name: string;
  /** The licence exactly as the package states it. */
  readonly licence: string;
  /** The decision log entry that approved it, such as "D-120". */
  readonly decision: string;
}

export interface LicencePolicy {
  /** SPDX licence identifiers in upper case. */
  readonly allowed: ReadonlySet<string>;
  readonly exceptions: readonly LicenceException[];
}

/** How a package ships: to the user's device in the app, or in the API's container (ADR-003). */
export type Delivery = 'JavaScript bundle' | 'native code' | 'server';

export interface ShippedPackage {
  readonly name: string;
  readonly version: string;
  readonly licence: string;
  readonly delivery: readonly Delivery[];
}

/** Reads the allow-list file and rejects malformed entries. */
export function parseLicencePolicy(json: unknown): LicencePolicy {
  if (!isRecord(json) || !Array.isArray(json.allowed) || !Array.isArray(json.exceptions)) {
    throw new Error('the licence allow-list needs an "allowed" array and an "exceptions" array');
  }
  const allowed = json.allowed.map((id: unknown, index) => {
    if (!isText(id)) {
      throw new Error(`allowed licence ${String(index)} needs to be a non-empty string`);
    }
    return id.toUpperCase();
  });
  const exceptions = json.exceptions.map((item: unknown, index): LicenceException => {
    if (!isRecord(item) || !isText(item.name) || !isText(item.licence) || !isText(item.decision)) {
      throw new Error(
        `licence exception ${String(index)} needs a non-empty "name", "licence" and "decision"`,
      );
    }
    return { name: item.name, licence: item.licence, decision: item.decision };
  });
  return { allowed: new Set(allowed), exceptions };
}

/**
 * Evaluates an SPDX licence expression such as "(MIT OR Apache-2.0)": OR
 * needs one allowed side and AND needs both. "A WITH B" is allowed only if
 * the allow-list names it in full. Text that is not an SPDX expression, such
 * as "SEE LICENSE IN LICENSE.md", is not allowed.
 */
export function isAllowed(expression: string, allowed: ReadonlySet<string>): boolean {
  const tokens = expression.replace(/[()]/g, ' $& ').trim().split(/\s+/);
  let position = 0;

  const peek = (): string | undefined => tokens[position]?.toUpperCase();
  const take = (): string => {
    const token = tokens[position];
    position += 1;
    if (token === undefined || ['(', ')', 'AND', 'OR', 'WITH'].includes(token.toUpperCase())) {
      throw new SyntaxError(`expected a licence identifier in "${expression}"`);
    }
    return token.toUpperCase();
  };

  const parseOr = (): boolean => {
    let result = parseAnd();
    while (peek() === 'OR') {
      position += 1;
      const right = parseAnd();
      result = result || right;
    }
    return result;
  };
  const parseAnd = (): boolean => {
    let result = parsePrimary();
    while (peek() === 'AND') {
      position += 1;
      const right = parsePrimary();
      result = result && right;
    }
    return result;
  };
  const parsePrimary = (): boolean => {
    if (peek() === '(') {
      position += 1;
      const result = parseOr();
      if (peek() !== ')') {
        throw new SyntaxError(`missing ")" in "${expression}"`);
      }
      position += 1;
      return result;
    }
    const id = take();
    if (peek() === 'WITH') {
      position += 1;
      return allowed.has(`${id} WITH ${take()}`);
    }
    return allowed.has(id);
  };

  try {
    const result = parseOr();
    return position === tokens.length && result;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return false;
    }
    throw error;
  }
}

/**
 * Returns the licence that a package.json states: the "license" field, or
 * the older "licenses" list, where any of the licences may be chosen.
 */
export function licenceOf(manifest: unknown): string {
  if (!isRecord(manifest)) {
    return 'UNKNOWN';
  }
  const { license, licenses } = manifest;
  if (isText(license)) {
    return license.trim();
  }
  if (isRecord(license) && isText(license.type)) {
    return license.type.trim();
  }
  if (Array.isArray(licenses)) {
    const types = licenses.flatMap((item: unknown) =>
      isRecord(item) && isText(item.type) ? [item.type.trim()] : [],
    );
    if (types.length > 0) {
      return types.join(' OR ');
    }
  }
  return 'UNKNOWN';
}

/**
 * Returns the package folder of a file in node_modules, such as
 * "/node_modules/.pnpm/b@1.0.0/node_modules/@a/b" for a file in @a/b, or
 * undefined for a file outside node_modules.
 */
export function packageRoot(file: string): string | undefined {
  const marker = 'node_modules/';
  const normalised = file.replaceAll('\\', '/');
  const start = normalised.lastIndexOf(marker) + marker.length;
  if (start < marker.length) {
    return undefined;
  }
  const [first = '', second = ''] = normalised.slice(start).split('/');
  const name = first.startsWith('@') ? `${first}/${second}` : first;
  if (first === '' || name.endsWith('/')) {
    return undefined;
  }
  return normalised.slice(0, start) + name;
}

/** Returns the shipped packages whose licence is neither allowed nor excepted. */
export function findLicenceViolations(
  packages: readonly ShippedPackage[],
  policy: LicencePolicy,
): ShippedPackage[] {
  return packages.filter(
    (item) =>
      !isAllowed(item.licence, policy.allowed) &&
      !policy.exceptions.some(
        (exception) => exception.name === item.name && exception.licence === item.licence,
      ),
  );
}

/** Returns the exceptions that no shipped package needs any longer. */
export function findUnusedExceptions(
  packages: readonly ShippedPackage[],
  policy: LicencePolicy,
): LicenceException[] {
  return policy.exceptions.filter(
    (exception) =>
      !packages.some(
        (item) =>
          item.name === exception.name &&
          item.licence === exception.licence &&
          !isAllowed(item.licence, policy.allowed),
      ),
  );
}
