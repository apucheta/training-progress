import { inject, Injectable } from '@angular/core';
import { Profile } from '../../domain/models';
import { ProfileRepository } from '../../domain/repositories';
import { SUPABASE_CLIENT, throwOnError } from './supabase-client';

@Injectable()
export class SupabaseProfileRepository extends ProfileRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  async get(): Promise<Profile | null> {
    const result = await this.client
      .from('profiles')
      .select('height_cm, range_min_kg, range_max_kg');
    throwOnError(result);
    const row = result.data?.[0];
    if (!row) return null;
    return {
      heightCm: row.height_cm,
      customRange:
        row.range_min_kg === null ? null : { minKg: row.range_min_kg, maxKg: row.range_max_kg },
    };
  }

  async save({ heightCm, customRange }: Profile): Promise<void> {
    throwOnError(
      await this.client.from('profiles').upsert(
        {
          height_cm: heightCm,
          range_min_kg: customRange?.minKg ?? null,
          range_max_kg: customRange?.maxKg ?? null,
        },
        { onConflict: 'user_id' },
      ),
    );
  }
}
