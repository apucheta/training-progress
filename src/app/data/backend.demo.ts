import { Provider } from '@angular/core';
import {
  AuthGateway,
  CheckInRepository,
  ProfileRepository,
  TrainingSessionRepository,
  WeightGoalRepository,
  WeightRepository,
} from '../domain/repositories';
import {
  DemoAuthGateway,
  DemoCheckInRepository,
  DemoProfileRepository,
  DemoTrainingSessionRepository,
  DemoWeightGoalRepository,
  DemoWeightRepository,
} from './demo/demo-repositories';

export const isBackendConfigured = true;

export const provideBackend = (): Provider[] => [
  { provide: AuthGateway, useClass: DemoAuthGateway },
  { provide: WeightRepository, useClass: DemoWeightRepository },
  { provide: WeightGoalRepository, useClass: DemoWeightGoalRepository },
  { provide: ProfileRepository, useClass: DemoProfileRepository },
  { provide: CheckInRepository, useClass: DemoCheckInRepository },
  { provide: TrainingSessionRepository, useClass: DemoTrainingSessionRepository },
];
