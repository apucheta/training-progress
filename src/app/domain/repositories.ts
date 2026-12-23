import { Signal } from '@angular/core';
import {
  AuthUser,
  CheckIn,
  NewCheckIn,
  NewTrainingSession,
  NewWeightEntry,
  TrainingSession,
  WeightEntry,
} from './models';

export abstract class AuthGateway {
  abstract readonly ready: Promise<void>;
  abstract readonly user: Signal<AuthUser | null>;
  abstract signIn(email: string, password: string): Promise<void>;
  abstract signOut(): Promise<void>;
}

export abstract class WeightRepository {
  abstract list(): Promise<WeightEntry[]>;
  abstract save(entry: NewWeightEntry): Promise<void>;
  abstract remove(id: string): Promise<void>;
}

export abstract class CheckInRepository {
  abstract list(): Promise<CheckIn[]>;
  abstract create(checkIn: NewCheckIn): Promise<void>;
  abstract remove(checkIn: CheckIn): Promise<void>;
}

export abstract class TrainingSessionRepository {
  abstract list(): Promise<TrainingSession[]>;
  abstract add(session: NewTrainingSession): Promise<void>;
  abstract remove(id: string): Promise<void>;
}
