// Releases of the test package for the tests.
import { buildRelease, formatProblem, type ContentRelease } from '@teoriproffs/content-schema';
import { loadTestPackage } from '@teoriproffs/test-package';

const testPackage = loadTestPackage();

/** A release of the test package with the given number. */
export function testRelease(number = 1): ContentRelease {
  const { release, problems } = buildRelease(
    {
      definition: testPackage.definition,
      items: [
        ...testPackage.questions,
        ...testPackage.roadSigns,
        ...testPackage.theorySections,
        ...testPackage.moments,
      ],
      provisions: testPackage.provisions,
      coursePlan: testPackage.coursePlan,
    },
    { builtAt: '2026-12-10T10:00:00.000Z' },
  );
  if (problems.length > 0) throw new Error(problems.map(formatProblem).join('\n'));
  return { ...release, number };
}
