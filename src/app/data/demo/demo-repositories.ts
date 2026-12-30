import { Injectable, signal } from '@angular/core';
import { fromDayNumber, toDayNumber, today } from '../../domain/local-date';
import {
  AuthUser,
  CheckIn,
  CheckInDetails,
  Feeling,
  NewCheckIn,
  NewTrainingSession,
  NewWeightEntry,
  NewWeightGoal,
  Profile,
  TrainingSession,
  WeightEntry,
  WeightGoal,
} from '../../domain/models';
import {
  AuthGateway,
  CheckInRepository,
  ProfileRepository,
  TrainingSessionRepository,
  WeightGoalRepository,
  WeightRepository,
} from '../../domain/repositories';

const daysAgo = (days: number) => fromDayNumber(toDayNumber(today()) - days);
const newestFirst = <T>(items: T[], date: (item: T) => string) =>
  [...items].sort((a, b) => date(b).localeCompare(date(a)));

const samplePhoto = (color: string, waist: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="${color}"/><g fill="#f4f1ee"><circle cx="300" cy="190" r="70"/><rect x="${300 - waist}" y="280" width="${waist * 2}" height="280" rx="60"/><rect x="${290 - waist}" y="560" width="${waist - 10}" height="220" rx="30"/><rect x="320" y="560" width="${waist - 10}" height="220" rx="30"/></g></svg>`,
  )}`;

@Injectable()
export class DemoAuthGateway extends AuthGateway {
  readonly ready = Promise.resolve();
  readonly user = signal<AuthUser | null>({ id: 'demo', email: 'demo@example.test' });

  async signIn(email: string): Promise<void> {
    this.user.set({ id: 'demo', email });
  }

  async signOut(): Promise<void> {
    this.user.set(null);
  }
}

@Injectable()
export class DemoWeightRepository extends WeightRepository {
  private entries: WeightEntry[] = [82.4, 82.1, 81.2, 81.5, 80.6, 80.2, 79.7, 79.9, 79.1].map(
    (weightKg, index) => ({
      id: crypto.randomUUID(),
      measuredOn: daysAgo(63 - index * 7),
      weightKg,
    }),
  );

  async list(): Promise<WeightEntry[]> {
    return newestFirst(this.entries, (entry) => entry.measuredOn);
  }

  async save(entry: NewWeightEntry): Promise<void> {
    this.entries = [
      ...this.entries.filter(({ measuredOn }) => measuredOn !== entry.measuredOn),
      { ...entry, id: crypto.randomUUID() },
    ];
  }

  async remove(id: string): Promise<void> {
    this.entries = this.entries.filter((entry) => entry.id !== id);
  }
}

@Injectable()
export class DemoWeightGoalRepository extends WeightGoalRepository {
  private goals: WeightGoal[] = [
    { id: 'demo-1', startedOn: daysAgo(63), startKg: 82.4, targetKg: 80 },
  ];

  async list(): Promise<WeightGoal[]> {
    return this.goals;
  }

  async add(goal: NewWeightGoal): Promise<void> {
    this.goals = [{ ...goal, id: crypto.randomUUID() }, ...this.goals];
  }

  async remove(ids: readonly string[]): Promise<void> {
    this.goals = this.goals.filter(({ id }) => !ids.includes(id));
  }
}

@Injectable()
export class DemoProfileRepository extends ProfileRepository {
  private profile: Profile = { heightCm: 175, customRange: null };

  async get(): Promise<Profile> {
    return this.profile;
  }

  async save(profile: Profile): Promise<void> {
    this.profile = profile;
  }
}

@Injectable()
export class DemoCheckInRepository extends CheckInRepository {
  private checkIns: CheckIn[] = [
    {
      id: 'demo-1',
      takenOn: daysAgo(63),
      note: 'Primera foto',
      photoPath: 'demo/1',
      photoUrl: samplePhoto('#6b4b45', 105),
    },
    {
      id: 'demo-2',
      takenOn: daysAgo(7),
      note: 'Mejor guardia',
      photoPath: 'demo/2',
      photoUrl: samplePhoto('#40586b', 85),
    },
  ];

  async list(): Promise<CheckIn[]> {
    return newestFirst(this.checkIns, (checkIn) => checkIn.takenOn);
  }

  async create({ takenOn, note, photo }: NewCheckIn): Promise<void> {
    const id = crypto.randomUUID();
    this.checkIns = [
      { id, takenOn, note, photoPath: `demo/${id}`, photoUrl: URL.createObjectURL(photo) },
      ...this.checkIns,
    ];
  }

  async update(id: string, details: CheckInDetails): Promise<void> {
    this.checkIns = this.checkIns.map((checkIn) =>
      checkIn.id === id ? { ...checkIn, ...details } : checkIn,
    );
  }

  async remove({ id }: CheckIn): Promise<void> {
    this.checkIns = this.checkIns.filter((checkIn) => checkIn.id !== id);
  }
}

const SAMPLE_SESSIONS: [number, string, number, Feeling, string][] = [
  [1, 'Boxeo', 60, 4, 'Jab y desplazamientos'],
  [4, 'Correr', 45, 3, 'Ritmo suave'],
  [7, 'Boxeo', 60, 5, ''],
  [10, 'Bicicleta', 45, 4, ''],
  [13, 'Correr', 30, 3, ''],
  [15, 'Boxeo', 60, 2, 'Mucho cansancio'],
  [28, 'Correr', 30, 3, ''],
  [29, 'Boxeo', 60, 4, ''],
  [35, 'Bicicleta', 60, 4, ''],
  [39, 'Boxeo', 45, 3, ''],
  [41, 'Correr', 40, 4, ''],
  [43, 'Boxeo', 60, 4, ''],
  [47, 'Correr', 30, 3, ''],
  [49, 'Boxeo', 60, 2, 'Primera clase'],
];

@Injectable()
export class DemoTrainingSessionRepository extends TrainingSessionRepository {
  private sessions: TrainingSession[] = SAMPLE_SESSIONS.map(
    ([days, activity, durationMinutes, feeling, note], index) => ({
      id: `demo-${index + 1}`,
      trainedOn: daysAgo(days),
      activity,
      durationMinutes,
      feeling,
      note,
    }),
  );

  async list(): Promise<TrainingSession[]> {
    return newestFirst(this.sessions, (session) => session.trainedOn);
  }

  async add(session: NewTrainingSession): Promise<void> {
    this.sessions = [{ ...session, id: crypto.randomUUID() }, ...this.sessions];
  }

  async update(id: string, session: NewTrainingSession): Promise<void> {
    this.sessions = this.sessions.map((stored) => (stored.id === id ? { ...session, id } : stored));
  }

  async remove(id: string): Promise<void> {
    this.sessions = this.sessions.filter((session) => session.id !== id);
  }
}
