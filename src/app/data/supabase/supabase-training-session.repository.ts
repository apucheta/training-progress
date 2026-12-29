import { inject, Injectable } from '@angular/core';
import { NewTrainingSession, TrainingSession } from '../../domain/models';
import { TrainingSessionRepository } from '../../domain/repositories';
import { SUPABASE_CLIENT, throwOnError } from './supabase-client';

const toRow = ({ trainedOn, activity, durationMinutes, feeling, note }: NewTrainingSession) => ({
  trained_on: trainedOn,
  activity,
  duration_minutes: durationMinutes,
  feeling,
  note,
});

@Injectable()
export class SupabaseTrainingSessionRepository extends TrainingSessionRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  async list(): Promise<TrainingSession[]> {
    const result = await this.client
      .from('training_sessions')
      .select('id, trained_on, activity, duration_minutes, feeling, note')
      .order('trained_on', { ascending: false })
      .order('created_at', { ascending: false });
    throwOnError(result);
    return (result.data ?? []).map((row) => ({
      id: row.id,
      trainedOn: row.trained_on,
      activity: row.activity,
      durationMinutes: row.duration_minutes,
      feeling: row.feeling,
      note: row.note,
    }));
  }

  async add(session: NewTrainingSession): Promise<void> {
    throwOnError(await this.client.from('training_sessions').insert(toRow(session)));
  }

  async update(id: string, session: NewTrainingSession): Promise<void> {
    throwOnError(await this.client.from('training_sessions').update(toRow(session)).eq('id', id));
  }

  async remove(id: string): Promise<void> {
    throwOnError(await this.client.from('training_sessions').delete().eq('id', id));
  }
}
