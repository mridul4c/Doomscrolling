import { isValidEventName, sanitizeParams } from './sanitize';

describe('isValidEventName', () => {
  it('accepts snake_case and rejects invalid or overlong names', () => {
    expect(isValidEventName('onboarding_step_viewed')).toBe(true);
    expect(isValidEventName('1bad')).toBe(false);
    expect(isValidEventName('has space')).toBe(false);
    expect(isValidEventName('a'.repeat(41))).toBe(false);
    expect(isValidEventName('a'.repeat(40))).toBe(true);
  });
});

describe('sanitizeParams', () => {
  it('keeps primitives and drops everything else', () => {
    expect(
      sanitizeParams({ a: 'x', b: 2, c: true, d: undefined, e: null, f: { nested: 1 }, g: NaN }),
    ).toEqual({ a: 'x', b: 2, c: true });
  });

  it('truncates long strings and drops invalid keys', () => {
    const out = sanitizeParams({ long: 'z'.repeat(150), 'bad key': 1 });
    expect(out.long).toHaveLength(100);
    expect(out).not.toHaveProperty('bad key');
  });

  it('caps the number of params at 25', () => {
    const many = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`p${i}`, i]));
    expect(Object.keys(sanitizeParams(many))).toHaveLength(25);
  });

  it('handles missing params', () => {
    expect(sanitizeParams()).toEqual({});
  });
});
