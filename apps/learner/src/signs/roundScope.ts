// Which signs a round asks about (SWR-APP-272): every sign that the learner
// may study, from S18, one group, from its page (S46), or the groups that a
// moment is about, after its check (S41) and in Din plan.
import type { StoredRoadSign } from '@teoriproffs/local-store';

import type { SignFacts, SignGroup } from './signFacts';

export type RoundScope =
  { kind: 'all' } | { kind: 'group'; group: string } | { kind: 'moment'; moment: string };

type RoundParams = { group?: string } | { moment?: string };

/** The scope in the address of a round, such as /signs/practice?group=warning. */
export function roundScopeOf(params: Readonly<Record<string, unknown>>): RoundScope {
  if (typeof params.group === 'string') return { kind: 'group', group: params.group };
  if (typeof params.moment === 'string') return { kind: 'moment', moment: params.moment };
  return { kind: 'all' };
}

/** The address of a round with this scope. */
export function roundParams(scope: RoundScope): RoundParams {
  switch (scope.kind) {
    case 'all':
      return {};
    case 'group':
      return { group: scope.group };
    case 'moment':
      return { moment: scope.moment };
  }
}

/** The groups that the scope names, or undefined when it holds every sign. */
function groupsOf(scope: RoundScope, groups: readonly SignGroup[]): SignGroup[] | undefined {
  switch (scope.kind) {
    case 'all':
      return undefined;
    case 'group':
      return groups.filter(({ category }) => category.id === scope.group);
    case 'moment':
      return groups.filter(({ category }) => category.moment === scope.moment);
  }
}

interface ScopeSigns {
  /** The signs that the round may ask about. */
  signs: readonly StoredRoadSign[];
  /** The one group whose name the round has as its title. */
  group: SignGroup | undefined;
  /** Whether every group that the scope names comes with Hela vägen (SWR-APP-267). */
  locked: boolean;
}

/** What a round with this scope asks about. */
export function signsOf(
  scope: RoundScope,
  { open, groups }: Pick<SignFacts, 'open' | 'groups'>,
): ScopeSigns {
  const named = groupsOf(scope, groups);
  if (named === undefined) return { signs: open, group: undefined, locked: false };
  const mayStudy = named.filter((group) => group.open);
  return {
    signs: mayStudy.flatMap(({ signs }) => signs),
    group: named.length === 1 ? named[0] : undefined,
    locked: named.length > 0 && mayStudy.length === 0,
  };
}
