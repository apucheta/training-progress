export interface AuthUser {
  id: string;
  email: string;
}

export interface WeightEntry {
  id: string;
  measuredOn: string;
  weightKg: number;
}

export interface CheckIn {
  id: string;
  takenOn: string;
  note: string;
  photoPath: string;
  photoUrl: string;
}

export type Feeling = 1 | 2 | 3 | 4 | 5;

export interface TrainingSession {
  id: string;
  trainedOn: string;
  activity: string;
  durationMinutes: number;
  feeling: Feeling;
  note: string;
}

export interface WeightRange {
  minKg: number;
  maxKg: number;
}

export interface Profile {
  heightCm: number;
  customRange: WeightRange | null;
}

export interface WeightGoal {
  id: string;
  startedOn: string;
  startKg: number;
  targetKg: number;
}

export type NewWeightGoal = Omit<WeightGoal, 'id'>;
export type NewWeightEntry = Omit<WeightEntry, 'id'>;
export type NewTrainingSession = Omit<TrainingSession, 'id'>;
export type CheckInDetails = Pick<CheckIn, 'takenOn' | 'note'>;
export type NewCheckIn = CheckInDetails & { photo: Blob };

export const WEIGHT_LIMITS_KG = { min: 20, max: 400 };
export const HEIGHT_LIMITS_CM = { min: 120, max: 230 };
export const DURATION_LIMITS_MINUTES = { min: 1, max: 600 };
export const NOTE_MAX_LENGTH = 500;
export const ACTIVITY_MAX_LENGTH = 40;
