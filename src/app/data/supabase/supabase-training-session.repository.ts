import { inject, Injectable } from '@angular/core';
import { NewTrainingSession, TrainingSession } from '../../domain/models';
import { TrainingSessionRepository } from '../../domain/repositories';
import { SUPABASE_CLIENT, throwOnError } from './supabase-client';

@Injectable()
export class SupabaseTrainingSessionRepository extends TrainingSessionRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  async list(): Promise<TrainingSession[]> {
    const result = await this.client
      .from('training_sessions')
      .select('id, trained_on, duration_minutes, feeling, note')
      .order('trained_on', { ascending: false })
      .order('created_at', { ascending: false });
    throwOnError(result);
    return (result.data ?? []).map((row) => ({
      id: row.id,
      trainedOn: row.trained_on,
      durationMinutes: row.duration_minutes,
      feeling: row.feeling,
      note: row.note,
    }));
  }

  async add({ trainedOn, durationMinutes, feeling, note }: NewTrainingSession): Promise<void> {
    throwOnError(
      await this.client
        .from('training_sessions')
        .insert({ trained_on: trainedOn, duration_minutes: durationMinutes, feeling, note }),
    );
  }

  async remove(id: string): Promise<void> {
    throwOnError(await this.client.from('training_sessions').delete().eq('id', id));
  }
}
