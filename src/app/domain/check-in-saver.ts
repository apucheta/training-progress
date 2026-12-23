import { inject, Injectable } from '@angular/core';
import { NewCheckIn } from './models';
import { CheckInRepository, WeightRepository } from './repositories';

@Injectable({ providedIn: 'root' })
export class CheckInSaver {
  private readonly weights = inject(WeightRepository);
  private readonly checkIns = inject(CheckInRepository);

  async save({ weightKg, ...checkIn }: NewCheckIn & { weightKg: number }): Promise<void> {
    await this.weights.save({ measuredOn: checkIn.takenOn, weightKg });
    await this.checkIns.create(checkIn);
  }
}
