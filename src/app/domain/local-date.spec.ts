import { formatLocalDate, toLocalDate } from './local-date';

describe('local date', () => {
  it('uses the local calendar day late at night', () => {
    expect(toLocalDate(new Date(2027, 0, 4, 23, 59))).toBe('2027-01-04');
  });

  it('formats the same calendar day it receives', () => {
    expect(formatLocalDate('2027-01-04')).toBe('4 ene 2027');
  });
});
