import { CARD_DESIGN_WIDTH, captureSizeFor, cardHeightFor, fitCard } from './sizes';

describe('cardHeightFor', () => {
  it('keeps 9:16 for story and 1:1 for square', () => {
    expect(cardHeightFor('story', 360)).toBe(640);
    expect(cardHeightFor('square', 360)).toBe(360);
    expect(cardHeightFor('story', CARD_DESIGN_WIDTH)).toBe(640);
  });
});

describe('fitCard', () => {
  it('is limited by height for a tall story card in a wide box', () => {
    expect(fitCard('story', 320, 320)).toEqual({ width: 180, height: 320 });
  });

  it('is limited by width for a story card in a narrow box', () => {
    expect(fitCard('story', 90, 600)).toEqual({ width: 90, height: 160 });
  });

  it('fits a square by the smaller side', () => {
    expect(fitCard('square', 300, 200)).toEqual({ width: 200, height: 200 });
  });

  it('returns nothing until the box has been measured', () => {
    expect(fitCard('story', 0, 300)).toEqual({ width: 0, height: 0 });
    expect(fitCard('story', 300, -1)).toEqual({ width: 0, height: 0 });
  });
});

describe('captureSizeFor', () => {
  it('divides the target pixels by the device pixel ratio so exports are exactly 1080 px', () => {
    expect(captureSizeFor('story', 3)).toEqual({ width: 360, height: 640 });
    expect(captureSizeFor('square', 2)).toEqual({ width: 540, height: 540 });
    const { width, height } = captureSizeFor('story', 2.75);
    expect(width * 2.75).toBeCloseTo(1080);
    expect(height * 2.75).toBeCloseTo(1920);
  });

  it('survives a bad pixel ratio', () => {
    expect(captureSizeFor('square', 0)).toEqual({ width: 1080, height: 1080 });
  });
});
