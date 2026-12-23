import { Provider } from '@angular/core';
import {
  AuthGateway,
  CheckInRepository,
  TrainingSessionRepository,
  WeightRepository,
} from '../domain/repositories';
import {
  DemoAuthGateway,
  DemoCheckInRepository,
  DemoTrainingSessionRepository,
  DemoWeightRepository,
} from './demo/demo-repositories';

export const isBackendConfigured = true;

export const provideBackend = (): Provider[] => [
  { provide: AuthGateway, useClass: DemoAuthGateway },
  { provide: WeightRepository, useClass: DemoWeightRepository },
  { provide: CheckInRepository, useClass: DemoCheckInRepository },
  { provide: TrainingSessionRepository, useClass: DemoTrainingSessionRepository },
];
