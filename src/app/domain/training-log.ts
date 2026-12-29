import { TrainingSession } from './models';

export interface TrainingMonth {
  month: string;
  minutes: number;
  sessions: TrainingSession[];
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
