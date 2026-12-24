import { Profile, WeightEntry, WeightGoal, WeightRange } from './models';

const HEALTHY_BMI = { min: 18.5, max: 24.9 };
const STAGE_RATIO = 0.05;

export interface AchievedStage {
  targetKg: number;
  achievedOn: string;
}

export type GoalStatus =
  | { kind: 'active'; targetKg: number; remainingKg: number; closerByKg: number | null }
  | ({ kind: 'achieved'; nextTargetKg: number | null; isInRange: boolean } & AchievedStage);

const round = (value: number, decimals: number): number => Number(value.toFixed(decimals));

export const roundWeight = (weightKg: number): number => round(weightKg, 2);

export const healthyRange = ({ heightCm, customRange }: Profile): WeightRange => {
  if (customRange) return customRange;
  const squaredMeters = (heightCm / 100) ** 2;
  return {
    minKg: round(HEALTHY_BMI.min * squaredMeters, 1),
    maxKg: round(HEALTHY_BMI.max * squaredMeters, 1),
  };
};

export const nearestHealthyWeight = (
  weightKg: number,
  { minKg, maxKg }: WeightRange,
): number | null => {
  if (weightKg > maxKg) return maxKg;
  return weightKg < minKg ? minKg : null;
};

export const suggestNextStage = (weightKg: number, range: WeightRange): number | null => {
  if (weightKg > range.maxKg) {
    return Math.max(range.maxKg, round(weightKg * (1 - STAGE_RATIO), 1));
  }
  if (weightKg < range.minKg) {
    return Math.min(range.minKg, round(weightKg * (1 + STAGE_RATIO), 1));
  }
  return null;
};

const isReached = ({ startKg, targetKg }: WeightGoal, weightKg: number): boolean =>
  targetKg < startKg ? weightKg <= targetKg : weightKg >= targetKg;

const isBeforeReplacement = (
  goal: WeightGoal,
  next: WeightGoal | undefined,
  measuredOn: string,
): boolean =>
  !next ||
  measuredOn < next.startedOn ||
  (measuredOn === next.startedOn && isReached(goal, next.startKg));

export const achievedStages = (
  goalsNewestFirst: readonly WeightGoal[],
  entries: readonly WeightEntry[],
): AchievedStage[] => {
  const oldestEntries = [...entries].sort((a, b) => a.measuredOn.localeCompare(b.measuredOn));
  return goalsNewestFirst
    .flatMap((goal, index) => {
      const next: WeightGoal | undefined = goalsNewestFirst[index - 1];
      const reached = oldestEntries.find(
        ({ measuredOn, weightKg }) =>
          measuredOn >= goal.startedOn &&
          isReached(goal, weightKg) &&
          isBeforeReplacement(goal, next, measuredOn),
      );
      return reached ? [{ targetKg: goal.targetKg, achievedOn: reached.measuredOn }] : [];
    })
    .reverse();
};

export const goalStatus = (
  goalsNewestFirst: readonly WeightGoal[],
  entriesNewestFirst: readonly WeightEntry[],
  range: WeightRange | null,
): GoalStatus | null => {
  const [goal] = goalsNewestFirst;
  const [latest, previous] = entriesNewestFirst;
  if (!goal || !latest) return null;

  const [achieved] = achievedStages([goal], entriesNewestFirst);
  if (achieved) {
    const nextTargetKg = range && suggestNextStage(latest.weightKg, range);
    return {
      kind: 'achieved',
      ...achieved,
      nextTargetKg,
      isInRange: range !== null && nextTargetKg === null,
    };
  }

  const distance = (weightKg: number) => Math.abs(weightKg - goal.targetKg);
  return {
    kind: 'active',
    targetKg: goal.targetKg,
    remainingKg: roundWeight(distance(latest.weightKg)),
    closerByKg:
      previous && latest.measuredOn > goal.startedOn
        ? roundWeight(distance(previous.weightKg) - distance(latest.weightKg))
        : null,
  };
};
