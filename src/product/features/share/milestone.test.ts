import { parseMilestoneParams } from './milestone';

describe('parseMilestoneParams', () => {
  it('accepts the three milestone days with hours and an optional streak', () => {
    expect(parseMilestoneParams({ day: '7', hours: '4.9', streak: '7' })).toEqual({
      milestone: 7,
      hoursWon: 4.9,
      streakDays: 7,
    });
    expect(parseMilestoneParams({ day: '30', hours: '21' })).toEqual({
      milestone: 30,
      hoursWon: 21,
    });
    expect(parseMilestoneParams({ day: ['14'], hours: ['10'] })?.milestone).toBe(14);
  });

  it.each([
    [{ day: '8', hours: '5' }],
    [{ day: '7' }],
    [{ day: '7', hours: 'lots' }],
    [{ day: '7', hours: '-1' }],
    [{ day: '7', hours: '9999' }],
    [{}],
  ])('rejects %j', (raw) => {
    expect(parseMilestoneParams(raw)).toBeNull();
  });

  it('drops a nonsense streak instead of failing', () => {
    expect(parseMilestoneParams({ day: '7', hours: '5', streak: '-2' })).toEqual({
      milestone: 7,
      hoursWon: 5,
    });
    expect(
      parseMilestoneParams({ day: '7', hours: '5', streak: '400' })?.streakDays,
    ).toBeUndefined();
  });
});
