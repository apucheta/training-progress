import { TrainingSession } from './models';
import { sessionsByMonth } from './training-log';

describe('sessionsByMonth', () => {
  const session = (id: string, trainedOn: string, durationMinutes: number): TrainingSession => ({
    id,
    trainedOn,
    activity: 'Boxeo',
    durationMinutes,
    feeling: 4,
    note: '',
  });

  it('keeps the order and adds up the minutes of each month', () => {
    const months = sessionsByMonth([
      session('a', '2027-02-01', 60),
      session('b', '2027-01-31', 45),
      session('c', '2027-01-04', 30),
      session('d', '2026-01-04', 20),
    ]);
    expect(months.map(({ month, minutes }) => [month, minutes])).toEqual([
      ['2027-02', 60],
      ['2027-01', 75],
      ['2026-01', 20],
    ]);
    expect(months[1].sessions.map(({ id }) => id)).toEqual(['b', 'c']);
  });

  it('has no months without sessions', () => {
    expect(sessionsByMonth([])).toEqual([]);
  });
});
