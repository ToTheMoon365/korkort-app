import type { z } from 'zod';

import { checkCoursePlan, checkItem, checkPackage, checkProvision } from './checks.ts';
import { formatPath, type ContentProblem } from './problems.ts';
import { contentFileSchema, type ContentFile } from './schema.ts';

export interface ValidationResult {
  /** The content with its defaults filled in, when it matches the schema. */
  content: ContentFile | undefined;
  problems: ContentProblem[];
}

type Issue = z.ZodError['issues'][number];

/** The software requirements behind the fields, for the problems that the schema finds. */
const fieldRequirements: Readonly<Record<string, string>> = {
  sources: 'SWR-CMS-003',
  state: 'SWR-CMS-025',
  verifications: 'SWR-CMS-029',
  origin: 'SWR-CMS-032',
};

/**
 * Validates parsed content against the content schema (SWR-CMS-024) and then
 * runs the checks on the single item or package. `name` names the content in
 * problems when it has no valid ID, for example its file name.
 */
export function validateContent(input: unknown, name = ''): ValidationResult {
  const parsed = contentFileSchema.safeParse(input, { reportInput: true });
  if (parsed.success) {
    const content = parsed.data;
    return {
      content,
      problems: checksFor(content),
    };
  }
  const item = textField(input, 'id') ?? name;
  const kind = textField(input, 'kind');
  return {
    content: undefined,
    problems: parsed.error.issues.map((issue) => toProblem(issue, item, kind)),
  };
}

/** The checks on single files that the schema cannot express. */
function checksFor(content: ContentFile): ContentProblem[] {
  switch (content.kind) {
    case 'package':
      return checkPackage(content);
    case 'course-plan':
      return checkCoursePlan(content);
    case 'provision':
      return checkProvision(content);
    default:
      return checkItem(content);
  }
}

function toProblem(issue: Issue, item: string, kind: string | undefined): ContentProblem {
  // A field that is absent, or empty in YAML, fails as a wrong type or a value
  // outside an enum. Both read better as one message.
  const absent = issue.input === undefined || issue.input === null;
  const missing = absent && (issue.code === 'invalid_type' || issue.code === 'invalid_value');
  const empty = missing && issue.path.length === 0;
  return {
    item,
    path: formatPath(issue.path),
    message: empty ? 'is empty' : missing ? 'is required' : issue.message,
    requirement: requirementFor(issue.path, kind),
  };
}

function requirementFor(path: readonly PropertyKey[], kind: string | undefined): string {
  const [field] = path;
  const byField = typeof field === 'string' ? fieldRequirements[field] : undefined;
  if (byField !== undefined) return byField;
  if (kind === 'package') return packageRequirement(path);
  if (kind === 'road-sign') return field === 'similar' ? 'SWR-CMS-062' : 'SWR-CMS-049';
  if (kind === 'provision') return 'SWR-CMS-004';
  if (kind === 'course-plan') return 'SWR-CMS-056';
  if (kind === 'moment') return field === 'goals' ? 'SWR-CMS-056' : 'SWR-CMS-055';
  if (kind === 'lesson') return field === 'check' ? 'SWR-CMS-058' : 'SWR-CMS-010';
  if (kind === 'situation') return field === 'order' ? 'SWR-CMS-068' : 'SWR-CMS-067';
  if (kind === 'question') return path.includes('alt') ? 'SWR-CMS-015' : 'SWR-CMS-023';
  return 'SWR-CMS-024';
}

function packageRequirement(path: readonly PropertyKey[]): string {
  const [field, child, part] = path;
  if (field === 'roadSignCategories') {
    if (part === 'about') return 'SWR-CMS-063';
    if (part === 'moment') return 'SWR-CMS-064';
    return part === 'sign' ? 'SWR-CMS-066' : 'SWR-CMS-050';
  }
  if (field === 'freeTier') return child === 'examFormat' ? 'SWR-CMS-053' : 'SWR-CMS-038';
  return 'SWR-CMS-036';
}

function textField(input: unknown, key: string): string | undefined {
  if (typeof input !== 'object' || input === null) return undefined;
  const value: unknown = Reflect.get(input, key);
  return typeof value === 'string' ? value : undefined;
}
