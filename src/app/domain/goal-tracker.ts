import { inject, Injectable } from '@angular/core';
import { ProfileRepository, WeightGoalRepository, WeightRepository } from './repositories';
import { GoalStatus, goalStatus, healthyRange } from './weight-goal';

@Injectable({ providedIn: 'root' })
export class GoalTracker {
  private readonly weights = inject(WeightRepository);
  private readonly goals = inject(WeightGoalRepository);
  private readonly profiles = inject(ProfileRepository);

  async status(): Promise<GoalStatus | null> {
    const [weights, goals, profile] = await Promise.all([
      this.weights.list(),
      this.goals.list(),
      this.profiles.get(),
    ]);
    return goalStatus(goals, weights, profile && healthyRange(profile));
  }
}
