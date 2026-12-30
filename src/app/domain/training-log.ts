import { fromDayNumber, toDayNumber } from './local-date';
import { TrainingSession } from './models';

export interface TrainingMonth {
  month: string;
  minutes: number;
  sessions: TrainingSession[];
}

export interface TrainingDay {
  date: string;
  activities: string[];
  isToday: boolean;
  isFuture: boolean;
}

export interface RecentTraining {
  count: number;
  weekCount: number;
  lastTrainedOn: string | null;
  weeks: TrainingDay[][];
}

export const sessionsByMonth = (sessionsNewestFirst: readonly TrainingSession[]): TrainingMonth[] =>
  sessionsNewestFirst.reduce<TrainingMonth[]>((months, session) => {
    const month = session.trainedOn.slice(0, 7);
    const current = months.at(-1);
    if (current?.month === month) {
      current.sessions.push(session);
      current.minutes += session.durationMinutes;
      return months;
    }
    return [...months, { month, minutes: session.durationMinutes, sessions: [session] }];
  }, []);

const RECENT_WEEKS = 8;
const CALENDAR_WEEKS = 4;
const MONDAY_OFFSET = 3;

const mondayOf = (day: number): number => day - ((day + MONDAY_OFFSET) % 7);

export const recentTraining = (
  sessionsNewestFirst: readonly TrainingSession[],
  today: string,
): RecentTraining => {
  const thisMonday = mondayOf(toDayNumber(today));
  const weeksAgo = ({ trainedOn }: TrainingSession) =>
    (thisMonday - mondayOf(toDayNumber(trainedOn))) / 7;
  const recent = sessionsNewestFirst.filter((session) => weeksAgo(session) < RECENT_WEEKS);
  const oldest = sessionsNewestFirst.at(-1);
  const firstDay = thisMonday - (CALENDAR_WEEKS - 1) * 7;

  return {
    count: recent.length,
    weekCount: oldest ? Math.min(weeksAgo(oldest) + 1, RECENT_WEEKS) : 0,
    lastTrainedOn: sessionsNewestFirst[0]?.trainedOn ?? null,
    weeks: Array.from({ length: CALENDAR_WEEKS }, (_, week) =>
      Array.from({ length: 7 }, (_, weekday) => {
        const date = fromDayNumber(firstDay + week * 7 + weekday);
        return {
          date,
          activities: recent
            .filter(({ trainedOn }) => trainedOn === date)
            .map(({ activity }) => activity),
          isToday: date === today,
          isFuture: date > today,
        };
      }),
    ),
  };
};
