import { fillTemplate } from './template';

describe('fillTemplate', () => {
  it('fills known placeholders, including repeats and numbers', () => {
    expect(fillTemplate('{a} and {b} and {a}', { a: 'x', b: 2 })).toBe('x and 2 and x');
  });

  it('leaves unknown placeholders visible', () => {
    expect(fillTemplate('Hi {name}', {})).toBe('Hi {name}');
  });
});
