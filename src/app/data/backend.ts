import { Provider } from '@angular/core';
import { supabaseConfig } from '../config/supabase.config';
import {
  AuthGateway,
  CheckInRepository,
  TrainingSessionRepository,
  WeightRepository,
} from '../domain/repositories';
import { SupabaseAuthGateway } from './supabase/supabase-auth.gateway';
import { SupabaseCheckInRepository } from './supabase/supabase-check-in.repository';
import { SupabaseTrainingSessionRepository } from './supabase/supabase-training-session.repository';
import { SupabaseWeightRepository } from './supabase/supabase-weight.repository';

export const isBackendConfigured = Boolean(supabaseConfig.url && supabaseConfig.publishableKey);

export const provideBackend = (): Provider[] => [
  { provide: AuthGateway, useClass: SupabaseAuthGateway },
  { provide: WeightRepository, useClass: SupabaseWeightRepository },
  { provide: CheckInRepository, useClass: SupabaseCheckInRepository },
  { provide: TrainingSessionRepository, useClass: SupabaseTrainingSessionRepository },
];
