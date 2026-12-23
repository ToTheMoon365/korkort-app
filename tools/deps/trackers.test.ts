import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { findTrackers, matchEntry, parseDenylist, type ProjectNode } from './trackers.ts';

const denylist = parseDenylist(
  JSON.parse(readFileSync(new URL('tracker-denylist.json', import.meta.url), 'utf8')),
);
const app = '@teoriproffs/learner';

describe('deny list of advertising and tracking libraries', () => {
  it('TC-APP-106 finds a listed package that arrives as a transitive dependency', () => {
    const project: ProjectNode = {
      name: app,
      dependencies: {
        'example-ui-kit': {
          version: '1.0.0',
          dependencies: { 'react-native-fbsdk-next': { version: '13.4.1' } },
        },
      },
    };

    expect(findTrackers(project, denylist)).toEqual([
      {
        name: 'react-native-fbsdk-next',
        version: '13.4.1',
        reason: 'Meta SDK: advertising and cross-app tracking',
        path: [app, 'example-ui-kit', 'react-native-fbsdk-next'],
      },
    ]);
  });

  it('TC-APP-106 fails the check and names the package and the path to it', () => {
    const cli = fileURLToPath(new URL('check-trackers.ts', import.meta.url));
    const tree = fileURLToPath(new URL('fixtures/learner-with-tracker.json', import.meta.url));

    const result = spawnSync(process.execPath, [cli, '--tree', tree], { encoding: 'utf8' });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('react-native-fbsdk-next@13.4.1');
    expect(result.stderr).toContain(`via ${app} > example-ui-kit > react-native-fbsdk-next`);
  });

  it('passes a tree without listed packages', () => {
    const project: ProjectNode = {
      name: app,
      dependencies: { expo: { version: '58.1.0', dependencies: { react: { version: '19.3.0' } } } },
    };

    expect(findTrackers(project, denylist)).toEqual([]);
  });

  it('checks development and optional dependencies as well', () => {
    const project: ProjectNode = {
      name: app,
      devDependencies: { 'mixpanel-react-native': { version: '3.0.0' } },
      optionalDependencies: { 'react-native-adjust': { version: '5.0.0' } },
    };

    expect(findTrackers(project, denylist).map((finding) => finding.name)).toEqual([
      'mixpanel-react-native',
      'react-native-adjust',
    ]);
  });

  it('reports a package version once when several paths lead to it', () => {
    const tracker = { 'react-native-appsflyer': { version: '6.0.0' } };
    const project: ProjectNode = {
      name: app,
      dependencies: {
        first: { version: '1.0.0', dependencies: tracker },
        second: { version: '1.0.0', dependencies: tracker },
      },
    };

    const findings = findTrackers(project, denylist);

    expect(findings).toHaveLength(1);
    expect(findings[0]?.path).toEqual([app, 'first', 'react-native-appsflyer']);
  });

  it('walks the full subtree when pnpm printed a deduped copy of it first', () => {
    const project: ProjectNode = {
      name: app,
      dependencies: {
        first: { version: '1.0.0', dependencies: { shared: { version: '2.0.0' } } },
        second: {
          version: '1.0.0',
          dependencies: {
            shared: {
              version: '2.0.0',
              dependencies: { 'react-native-branch': { version: '6.0.0' } },
            },
          },
        },
      },
    };

    expect(findTrackers(project, denylist).map((finding) => finding.path)).toEqual([
      [app, 'second', 'shared', 'react-native-branch'],
    ]);
  });

  it('matches every package of a listed scope and nothing outside it', () => {
    expect(matchEntry(denylist, '@amplitude/analytics-react-native')?.name).toBe('@amplitude/*');
    expect(matchEntry(denylist, '@amplitudex/analytics')).toBeUndefined();
    expect(matchEntry(denylist, 'amplitude')).toBeUndefined();
  });

  it('rejects a deny list entry without a reason', () => {
    expect(() => parseDenylist({ packages: [{ name: 'react-native-idfa' }] })).toThrow(
      'deny list entry 0 needs a non-empty "name" and "reason"',
    );
  });
});
