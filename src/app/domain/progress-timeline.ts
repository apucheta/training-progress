import { inject, Injectable } from '@angular/core';
import { CheckIn } from './models';
import { CheckInRepository, WeightRepository } from './repositories';

export const PHOTO_REFRESH_MS = 45 * 60_000;

export type TimelineCheckIn = CheckIn & { weightKg: number | null };

@Injectable({ providedIn: 'root' })
export class ProgressTimeline {
  private readonly weights = inject(WeightRepository);
  private readonly checkIns = inject(CheckInRepository);

  async list(): Promise<TimelineCheckIn[]> {
    const [checkIns, weights] = await Promise.all([this.checkIns.list(), this.weights.list()]);
    const weightByDate = new Map(weights.map(({ measuredOn, weightKg }) => [measuredOn, weightKg]));
    return checkIns.map((checkIn) => ({
      ...checkIn,
      weightKg: weightByDate.get(checkIn.takenOn) ?? null,
    }));
  }
}
