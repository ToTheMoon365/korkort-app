// What the API sells (ADR-007): each package, and one bundle of every
// package of a country that has more than one, for 1, 3 or 12 months
// (SWR-API-033, SWR-API-038, D-203). In the pilot the catalogue holds the
// car B package of Sweden. From the launch, the content releases list the
// packages (SWR-API-053).
import { pilotPackage } from './invitations.ts';

/** A package that the API sells. */
interface CataloguePackage {
  id: string;
  /** ISO 3166-1 alpha-2, such as SE. */
  country: string;
  /** Such as B. */
  licenceCategory: string;
}

export type Catalogue = readonly CataloguePackage[];

export const pilotCatalogue: Catalogue = [
  { id: pilotPackage, country: 'SE', licenceCategory: 'B' },
];

/** A product of the price table: a package, or the bundle of every package of a country. */
export interface Product {
  /** A package ID, such as se-b, or a bundle ID, such as se-bundle. */
  id: string;
  kind: 'package' | 'bundle';
  country: string;
  /** The packages that a purchase of the product gives access to. */
  packages: string[];
}

/** The ID of a country's bundle, such as se-bundle. */
function bundleId(country: string): string {
  return `${country.toLowerCase()}-bundle`;
}

/** Each package of the catalogue, then the bundle of each country with more than one. */
export function productsOf(catalogue: Catalogue): Product[] {
  const packages = catalogue.map((each): Product => ({
    id: each.id,
    kind: 'package',
    country: each.country,
    packages: [each.id],
  }));
  const countries = [...new Set(catalogue.map((each) => each.country))];
  const bundles = countries.map((country): Product => ({
    id: bundleId(country),
    kind: 'bundle',
    country,
    packages: catalogue.filter((each) => each.country === country).map((each) => each.id),
  }));
  return [...packages, ...bundles.filter((bundle) => bundle.packages.length > 1)];
}

/** The product with the ID, or undefined when the catalogue has none. */
export function productIn(catalogue: Catalogue, id: string): Product | undefined {
  return productsOf(catalogue).find((product) => product.id === id);
}

/**
 * The description of a purchase on Mollie's checkout page and the buyer's
 * statement, in Swedish, such as "Teoriproffs, behörighet B, 3 månader". It
 * names no person (ADR-007, section 3).
 */
export function descriptionOf(catalogue: Catalogue, product: Product, months: number): string {
  const period = months === 1 ? '1 månad' : `${String(months)} månader`;
  if (product.kind === 'bundle') return `Teoriproffs, alla behörigheter, ${period}`;
  const category = catalogue.find((each) => each.id === product.id)?.licenceCategory ?? product.id;
  return `Teoriproffs, behörighet ${category}, ${period}`;
}
