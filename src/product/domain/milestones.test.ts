import { milestoneToOffer, reachedMilestones } from './milestones';

describe('milestones', () => {
  it('reaches 7, 14 and 30 on those days', () => {
    expect(reachedMilestones(6)).toEqual([]);
    expect(reachedMilestones(7)).toEqual([7]);
    expect(reachedMilestones(20)).toEqual([14, 7]);
    expect(reachedMilestones(30)).toEqual([30, 14, 7]);
  });

  it('offers the highest reached milestone that has not been handled', () => {
    expect(milestoneToOffer(6, new Set())).toBeNull();
    expect(milestoneToOffer(7, new Set())).toBe(7);
    expect(milestoneToOffer(15, new Set())).toBe(14);
    expect(milestoneToOffer(15, new Set([14]))).toBe(7);
    expect(milestoneToOffer(15, new Set([14, 7]))).toBeNull();
    expect(milestoneToOffer(30, new Set([7, 14]))).toBe(30);
  });
});
