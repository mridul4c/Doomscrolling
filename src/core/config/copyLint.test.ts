import { findCopyViolations } from './copyLint';

describe('findCopyViolations', () => {
  it('passes clean habit-tool copy', () => {
    expect(
      findCopyViolations({ a: 'Win back 2 hours a week', b: ['Put your phone down'] }),
    ).toEqual([]);
  });

  it.each([
    'Overcome your phone addiction',
    'A treatment for scrolling',
    'Better than therapy',
    'Cure your habit',
    'Improves your mental health',
    'Reduces anxiety and depression',
    'Clinically proven',
    'Diagnose your usage',
  ])('flags "%s"', (text) => {
    expect(findCopyViolations(text).length).toBeGreaterThan(0);
  });

  it('reports the JSON path of a violation', () => {
    const violations = findCopyViolations({ steps: [{ title: 'Beat addiction' }] });
    expect(violations[0]?.path).toBe('$.steps[0].title');
  });

  it('does not flag harmless words that merely contain a banned stem', () => {
    expect(findCopyViolations('Treat yourself to a walk. Stay focused. Curated tips.')).toEqual([]);
  });
});
