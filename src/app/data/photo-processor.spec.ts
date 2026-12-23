import { fitWithin } from './photo-processor';

describe('fitWithin', () => {
  it('scales the longest side down and keeps the proportions', () => {
    expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it('never enlarges a small photo', () => {
    expect(fitWithin(640, 480, 1600)).toEqual({ width: 640, height: 480 });
  });
});
