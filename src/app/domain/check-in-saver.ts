import { inject, Injectable } from '@angular/core';
import { CheckInDetails, NewCheckIn } from './models';
import { CheckInRepository, WeightRepository } from './repositories';

interface TypedWeight {
  weightKg: number | null;
}

@Injectable({ providedIn: 'root' })
export class CheckInSaver {
  private readonly weights = inject(WeightRepository);
  private readonly checkIns = inject(CheckInRepository);

  async save({ weightKg, ...checkIn }: NewCheckIn & TypedWeight): Promise<void> {
    await this.saveWeight(checkIn.takenOn, weightKg);
    await this.checkIns.create(checkIn);
  }

  async update(id: string, { weightKg, ...details }: CheckInDetails & TypedWeight): Promise<void> {
    await this.saveWeight(details.takenOn, weightKg);
    await this.checkIns.update(id, details);
  }

  private async saveWeight(measuredOn: string, weightKg: number | null): Promise<void> {
    if (weightKg !== null) await this.weights.save({ measuredOn, weightKg });
  }
}
