import { TrainingSession } from './models';
import { recentTraining, sessionsByMonth } from './training-log';

const session = (id: string, trainedOn: string, durationMinutes: number): TrainingSession => ({
  id,
  trainedOn,
  activity: 'Boxeo',
  durationMinutes,
  feeling: 4,
  note: '',
});

describe('sessionsByMonth', () => {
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

describe('recentTraining', () => {
  const tuesday = '2026-12-29';

  it('counts the trainings of the last eight weeks, from Monday to today', () => {
    const recent = recentTraining(
      [
        session('a', '2026-12-28', 60),
        session('b', '2026-12-28', 30),
        session('c', '2026-11-09', 60),
        session('d', '2026-11-08', 60),
      ],
      tuesday,
    );
    expect(recent.count).toBe(3);
    expect(recent.weekCount).toBe(8);
    expect(recent.lastTrainedOn).toBe('2026-12-28');
  });

  it('counts only the weeks since the first training of a beginner', () => {
    expect(recentTraining([session('a', '2026-12-28', 60)], tuesday).weekCount).toBe(1);
    expect(recentTraining([session('a', '2026-12-27', 60)], tuesday).weekCount).toBe(2);
  });

  it('gives four whole weeks with the trained days, today and the days to come', () => {
    const { weeks } = recentTraining(
      [
        { ...session('a', '2026-12-28', 60), activity: 'Correr' },
        session('b', '2026-12-28', 30),
        session('c', '2026-12-07', 60),
        session('d', '2026-12-06', 60),
      ],
      tuesday,
    );
    const days = weeks.flat();
    expect(weeks.map((week) => week.length)).toEqual([7, 7, 7, 7]);
    expect([days[0].date, days[27].date]).toEqual(['2026-12-07', '2027-01-03']);
    expect(days.filter(({ activities }) => activities.length > 0)).toEqual([
      { date: '2026-12-07', activities: ['Boxeo'], isToday: false, isFuture: false },
      { date: '2026-12-28', activities: ['Correr', 'Boxeo'], isToday: false, isFuture: false },
    ]);
    expect(days.filter(({ isToday }) => isToday).map(({ date }) => date)).toEqual([tuesday]);
    expect(days.filter(({ isFuture }) => isFuture).length).toBe(5);
  });

  it('keeps Sunday in the week that started on Monday', () => {
    const { weeks } = recentTraining([], '2027-01-03');
    expect(weeks[3][0].date).toBe('2026-12-28');
    expect(weeks[3][6].isToday).toBe(true);
  });

  it('remembers the last training after a long break', () => {
    const recent = recentTraining([session('a', '2026-08-04', 60)], tuesday);
    expect(recent.count).toBe(0);
    expect(recent.lastTrainedOn).toBe('2026-08-04');
    expect(recentTraining([], tuesday).lastTrainedOn).toBeNull();
  });
});
