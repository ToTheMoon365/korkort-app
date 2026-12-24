import { describe, expect, it } from '@jest/globals';

import { momentsBehind } from './momentsBehind';

describe('the moments behind the mistakes (SWR-APP-253, SWR-APP-290)', () => {
  const item = (id: string, plan: number, ...knowledgePoints: string[]) => ({
    id,
    moment: { plan, knowledgePoints },
  });
  const missed = (...knowledgePoints: string[]) =>
    knowledgePoints.map((knowledgePoint) => ({ knowledgePoint }));
  const items = [item('late', 9, 'k1'), item('early', 2, 'k2'), item('most', 5, 'k3', 'k4')];

  it('TC-APP-208 TC-APP-240 come with the most missed questions first, and then in the order of the plan', () => {
    expect(
      momentsBehind(missed('k1', 'k2', 'k3', 'k4'), items).map((behind) => [
        behind.item.id,
        behind.missed,
      ]),
    ).toEqual([
      ['most', 2],
      ['early', 1],
      ['late', 1],
    ]);
  });

  it('leave out moments without a missed question, and questions without a moment', () => {
    expect(momentsBehind(missed('k5'), items)).toEqual([]);
    expect(momentsBehind([], items)).toEqual([]);
  });
});
