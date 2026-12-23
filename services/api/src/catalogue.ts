// What the API sells (ADR-007): each package and each country's bundle of
// every package of the country, for 3, 6 or 12 months (SWR-API-033,
// SWR-API-038). In the pilot the catalogue holds the car B package of
// Sweden. From the launch, the content releases list the packages
// (SWR-API-053).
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

/** The access periods in months (SWR-API-033). */
export const accessPeriods = [3, 6, 12] as const;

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

/** Each package of the catalogue, then each country's bundle. */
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
  return [...packages, ...bundles];
}

/** The product with the ID, or undefined when the catalogue has none. */
export function productIn(catalogue: Catalogue, id: string): Product | undefined {
  return productsOf(catalogue).find((product) => product.id === id);
}

/**
 * The description of a purchase on Mollie's checkout page and the buyer's
 * statement, in Swedish, such as "Teoriproffs, behörighet B, 6 månader". It
 * names no person (ADR-007, section 3).
 */
export function descriptionOf(catalogue: Catalogue, product: Product, months: number): string {
  if (product.kind === 'bundle') return `Teoriproffs, alla behörigheter, ${String(months)} månader`;
  const category = catalogue.find((each) => each.id === product.id)?.licenceCategory ?? product.id;
  return `Teoriproffs, behörighet ${category}, ${String(months)} månader`;
}
