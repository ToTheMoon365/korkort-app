import { describe, expect, it } from '@jest/globals';

import { isCoursePlan, rulesFirst } from './legalBasis';

const coursePlan = {
  name: 'Transportstyrelsens föreskrifter om kursplan, behörighet B',
  number: 'TSFS 2011:20',
  section: '3 kap. 2 §',
};
const rule = (section: string) => ({ name: 'Trafikförordningen', number: '1998:1276', section });

describe('legal basis', () => {
  it('TC-APP-182 knows a course plan by its name', () => {
    expect(isCoursePlan(coursePlan)).toBe(true);
    expect(isCoursePlan(rule('3 kap. 7 §'))).toBe(false);
  });

  it('TC-APP-182 names the rules before the course plan, each in the order cited', () => {
    expect(rulesFirst([coursePlan, rule('3 kap. 7 §'), rule('3 kap. 9 §')])).toEqual([
      rule('3 kap. 7 §'),
      rule('3 kap. 9 §'),
      coursePlan,
    ]);
    // A question that cites only the course plan still names it.
    expect(rulesFirst([coursePlan])).toEqual([coursePlan]);
  });
});
