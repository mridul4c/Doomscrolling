import { findCopyViolations } from '@/core/config';

import { brand } from './brand';
import { copy } from './copy';

// Add every product config module here as it lands (quiz, plan, paywall copy, notifications).
const copySources = { brand, copy };

describe('product copy', () => {
  it('contains no medical or diagnostic language', () => {
    expect(findCopyViolations(copySources)).toEqual([]);
  });
});
