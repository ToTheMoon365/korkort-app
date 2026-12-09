// Reads a package folder of content files, as the content file format in
// packages/content-schema/README.md describes it.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import type {
  ContentItem,
  ContentPackage,
  ContentProblem,
  PackageContent,
  Provision,
} from '@kortklar/content-schema';
import { readContentFile } from '@kortklar/content-schema/files';

export interface FolderResult {
  /** Undefined when the folder has no valid package definition. */
  content: PackageContent | undefined;
  problems: ContentProblem[];
}

/**
 * Reads and checks every YAML file below `folder`. Each file gets the content
 * checks on single items, and each media file that an item names must exist.
 */
export function readPackageFolder(folder: string): FolderResult {
  const problems: ContentProblem[] = [];
  const items: ContentItem[] = [];
  const provisions: Provision[] = [];
  const definitions: ContentPackage[] = [];

  const files = listFiles(folder).filter((file) => file.endsWith('.yaml'));
  for (const file of files) {
    const result = readContentFile(file, readFileSync(path.join(folder, file), 'utf8'));
    problems.push(...result.problems);
    const { content } = result;
    if (content === undefined) continue;
    if (content.kind === 'package') definitions.push(content);
    else if (content.kind === 'provision') provisions.push(content);
    else items.push(content);
  }

  for (const item of items) {
    for (const file of mediaFiles(item)) {
      if (!existsSync(path.join(folder, file))) {
        const message = `names ${file}, which the package folder does not have`;
        problems.push({ item: item.id, path: '', message, requirement: 'SWR-CMS-024' });
      }
    }
  }

  const [definition] = definitions;
  if (definition === undefined) {
    const message = 'the package folder has no package.yaml with a valid package definition';
    problems.push({ item: '', path: '', message, requirement: 'SWR-CMS-036' });
    return { content: undefined, problems };
  }
  return { content: { definition, items, provisions }, problems };
}

/** The media files that an item names, as paths in the package folder. */
export function mediaFiles(item: ContentItem): string[] {
  switch (item.kind) {
    case 'question':
      return [
        ...(item.media === undefined ? [] : [item.media.file]),
        ...item.options.flatMap((option) =>
          option.image === undefined ? [] : [option.image.file],
        ),
      ];
    case 'road-sign':
      return [item.image];
    case 'theory-section':
      return item.images.map(({ file }) => file);
  }
}

/** Every file below `folder` as a relative path with forward slashes, in a stable order. */
function listFiles(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => statSync(path.join(folder, file)).isFile())
    .map((file) => file.split(path.sep).join('/'))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}
