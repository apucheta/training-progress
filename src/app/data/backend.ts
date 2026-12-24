import { Provider } from '@angular/core';
import { supabaseConfig } from '../config/supabase.config';
import {
  AuthGateway,
  CheckInRepository,
  ProfileRepository,
  TrainingSessionRepository,
  WeightGoalRepository,
  WeightRepository,
} from '../domain/repositories';
import { SupabaseAuthGateway } from './supabase/supabase-auth.gateway';
import { SupabaseCheckInRepository } from './supabase/supabase-check-in.repository';
import { SupabaseProfileRepository } from './supabase/supabase-profile.repository';
import { SupabaseTrainingSessionRepository } from './supabase/supabase-training-session.repository';
import { SupabaseWeightGoalRepository } from './supabase/supabase-weight-goal.repository';
import { SupabaseWeightRepository } from './supabase/supabase-weight.repository';

export const isBackendConfigured = Boolean(supabaseConfig.url && supabaseConfig.publishableKey);

export const provideBackend = (): Provider[] => [
  { provide: AuthGateway, useClass: SupabaseAuthGateway },
  { provide: WeightRepository, useClass: SupabaseWeightRepository },
  { provide: WeightGoalRepository, useClass: SupabaseWeightGoalRepository },
  { provide: ProfileRepository, useClass: SupabaseProfileRepository },
  { provide: CheckInRepository, useClass: SupabaseCheckInRepository },
  { provide: TrainingSessionRepository, useClass: SupabaseTrainingSessionRepository },
];
