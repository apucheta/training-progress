import { Signal } from '@angular/core';
import {
  AuthUser,
  CheckIn,
  CheckInDetails,
  NewCheckIn,
  NewTrainingSession,
  NewWeightEntry,
  NewWeightGoal,
  Profile,
  TrainingSession,
  WeightEntry,
  WeightGoal,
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

export abstract class ProfileRepository {
  abstract get(): Promise<Profile | null>;
  abstract save(profile: Profile): Promise<void>;
}

export abstract class WeightGoalRepository {
  abstract list(): Promise<WeightGoal[]>;
  abstract add(goal: NewWeightGoal): Promise<void>;
  abstract remove(ids: readonly string[]): Promise<void>;
}

export abstract class CheckInRepository {
  abstract list(): Promise<CheckIn[]>;
  abstract create(checkIn: NewCheckIn): Promise<void>;
  abstract update(id: string, details: CheckInDetails): Promise<void>;
  abstract remove(checkIn: CheckIn): Promise<void>;
}

export abstract class TrainingSessionRepository {
  abstract list(): Promise<TrainingSession[]>;
  abstract add(session: NewTrainingSession): Promise<void>;
  abstract update(id: string, session: NewTrainingSession): Promise<void>;
  abstract remove(id: string): Promise<void>;
}
