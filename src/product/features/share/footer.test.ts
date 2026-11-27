import { shareFooter } from './footer';

describe('shareFooter', () => {
  it('is just the call to action until a store URL exists', () => {
    expect(shareFooter('Win your time back.', '')).toBe('Win your time back.');
    expect(shareFooter('Win your time back.', '   ')).toBe('Win your time back.');
  });

  it('adds the store URL on its own line', () => {
    expect(shareFooter('Win your time back.', 'https://example.test/get')).toBe(
      'Win your time back.\nhttps://example.test/get',
    );
  });
});
