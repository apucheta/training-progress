import { inject, Injectable } from '@angular/core';
import { NewWeightEntry, WeightEntry } from '../../domain/models';
import { WeightRepository } from '../../domain/repositories';
import { SUPABASE_CLIENT, throwOnError } from './supabase-client';

@Injectable()
export class SupabaseWeightRepository extends WeightRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  async list(): Promise<WeightEntry[]> {
    const result = await this.client
      .from('weight_entries')
      .select('id, measured_on, weight_kg')
      .order('measured_on', { ascending: false });
    throwOnError(result);
    return (result.data ?? []).map((row) => ({
      id: row.id,
      measuredOn: row.measured_on,
      weightKg: row.weight_kg,
    }));
  }

  async save({ measuredOn, weightKg }: NewWeightEntry): Promise<void> {
    throwOnError(
      await this.client
        .from('weight_entries')
        .upsert(
          { measured_on: measuredOn, weight_kg: weightKg },
          { onConflict: 'user_id,measured_on' },
        ),
    );
  }

  async remove(id: string): Promise<void> {
    throwOnError(await this.client.from('weight_entries').delete().eq('id', id));
  }
}
