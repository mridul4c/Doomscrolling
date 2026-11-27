import { createTheme } from '@/core/theme';
import { expectReadableTheme } from '@/core/theme/contrastCheck';

import { brand } from './brand';

describe('product theme', () => {
  it('keeps every text and background pair readable after the brand overrides', () => {
    expectReadableTheme(createTheme(brand.theme));
  });
});
