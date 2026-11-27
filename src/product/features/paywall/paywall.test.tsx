import { hoursWonLabel, manageSubscriptionUrl } from './PaywallRoute';

describe('hoursWonLabel', () => {
  it('is the hours a week won back, from the quiz answers', () => {
    expect(hoursWonLabel({ age: '25_34', screen_time: 6, commitment: 'serious' })).toBe(
      '16.8 hours',
    );
    expect(hoursWonLabel({ age: '25_34', screen_time: 6, commitment: 'all_in' })).toBe(
      '23.1 hours',
    );
    expect(hoursWonLabel({ age: '25_34', screen_time: 6, commitment: 'casual' })).toBe(
      '10.5 hours',
    );
  });

  it('falls back to defaults when the quiz answers are missing', () => {
    expect(hoursWonLabel({})).toMatch(/^\d+(\.\d)? hours$/);
  });
});

describe('manageSubscriptionUrl', () => {
  it('prefers the store-supplied link and falls back to Google Play for this app', () => {
    expect(manageSubscriptionUrl('https://play.google.com/x')).toBe('https://play.google.com/x');
    expect(manageSubscriptionUrl(null)).toBe(
      'https://play.google.com/store/account/subscriptions?package=com.uppercrustlabs.quitscroll',
    );
  });
});
