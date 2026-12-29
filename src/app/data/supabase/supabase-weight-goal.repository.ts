import { inject, Injectable } from '@angular/core';
import { NewWeightGoal, WeightGoal } from '../../domain/models';
import { WeightGoalRepository } from '../../domain/repositories';
import { SUPABASE_CLIENT, throwOnError } from './supabase-client';

@Injectable()
export class SupabaseWeightGoalRepository extends WeightGoalRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  async list(): Promise<WeightGoal[]> {
    const result = await this.client
      .from('weight_goals')
      .select('id, started_on, start_kg, target_kg')
      .order('created_at', { ascending: false });
    throwOnError(result);
    return (result.data ?? []).map((row) => ({
      id: row.id,
      startedOn: row.started_on,
      startKg: row.start_kg,
      targetKg: row.target_kg,
    }));
  }

  async add({ startedOn, startKg, targetKg }: NewWeightGoal): Promise<void> {
    throwOnError(
      await this.client
        .from('weight_goals')
        .insert({ started_on: startedOn, start_kg: startKg, target_kg: targetKg }),
    );
  }

  async remove(ids: readonly string[]): Promise<void> {
    throwOnError(await this.client.from('weight_goals').delete().in('id', ids));
  }
}
