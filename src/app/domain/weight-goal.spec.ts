import { mockProfile, mockWeightGoal } from '../../mocks/weight-goals.mock';
import { WeightEntry, WeightGoal } from './models';
import {
  achievedStages,
  goalStatus,
  healthyRange,
  nearestHealthyWeight,
  suggestNextStage,
} from './weight-goal';

const entry = (measuredOn: string, weightKg: number): WeightEntry => ({
  id: measuredOn,
  measuredOn,
  weightKg,
});
const range = healthyRange(mockProfile);

describe('healthyRange', () => {
  it('uses BMI 18.5 to 24.9 for the height', () => {
    expect(range).toEqual({ minKg: 56.7, maxKg: 76.3 });
  });

  it('prefers the custom range', () => {
    const customRange = { minKg: 70, maxKg: 84 };
    expect(healthyRange({ heightCm: 175, customRange })).toEqual(customRange);
  });
});

describe('nearestHealthyWeight', () => {
  it('suggests the closest edge from outside and nothing from inside', () => {
    expect(nearestHealthyWeight(82.4, range)).toBe(76.3);
    expect(nearestHealthyWeight(50, range)).toBe(56.7);
    expect(nearestHealthyWeight(70, range)).toBeNull();
    expect(nearestHealthyWeight(76.3, range)).toBeNull();
  });
});

describe('suggestNextStage', () => {
  it('moves 5% at a time without passing the edge of the range', () => {
    expect(suggestNextStage(100, range)).toBe(95);
    expect(suggestNextStage(79, range)).toBe(76.3);
    expect(suggestNextStage(50, range)).toBe(52.5);
    expect(suggestNextStage(56, range)).toBe(56.7);
    expect(suggestNextStage(70, range)).toBeNull();
  });
});

describe('goalStatus', () => {
  const status = (entries: WeightEntry[], goals: WeightGoal[] = [mockWeightGoal]) =>
    goalStatus(goals, entries, range);

  it('has nothing to say without a goal or without weights', () => {
    expect(status([entry('2027-01-04', 82.4)], [])).toBeNull();
    expect(status([])).toBeNull();
  });

  it('tells the distance left and the progress of the last record', () => {
    expect(status([entry('2027-01-11', 81.6), entry('2027-01-04', 82.4)])).toEqual({
      kind: 'active',
      targetKg: 80,
      remainingKg: 1.6,
      closerByKg: 0.8,
    });
  });

  it('reports a step away from the target as negative progress', () => {
    expect(status([entry('2027-01-11', 83), entry('2027-01-04', 82.4)])).toMatchObject({
      remainingKg: 3,
      closerByKg: -0.6,
    });
  });

  it('has no progress to report before a record after the start', () => {
    expect(status([entry('2027-01-04', 82.4), entry('2027-01-01', 83)])).toMatchObject({
      closerByKg: null,
    });
  });

  it('measures the distance upwards when the target is to gain weight', () => {
    const gain = { ...mockWeightGoal, startKg: 52, targetKg: 57 };
    expect(status([entry('2027-01-11', 53.5), entry('2027-01-04', 52)], [gain])).toMatchObject({
      remainingKg: 3.5,
      closerByKg: 1.5,
    });
    expect(status([entry('2027-01-11', 57.2), entry('2027-01-04', 52)], [gain])).toMatchObject({
      kind: 'achieved',
      nextTargetKg: null,
    });
  });

  it('proposes a new goal when the achieved one is still above the healthy range', () => {
    expect(status([entry('2027-02-01', 80), entry('2027-01-04', 82.4)])).toEqual({
      kind: 'achieved',
      targetKg: 80,
      achievedOn: '2027-02-01',
      nextTargetKg: 76.3,
      isInRange: false,
    });
  });

  it('proposes nothing when the achieved weight is inside the range', () => {
    const goal = { ...mockWeightGoal, targetKg: 76 };
    expect(status([entry('2027-02-01', 75.8), entry('2027-01-04', 82.4)], [goal])).toMatchObject({
      kind: 'achieved',
      nextTargetKg: null,
      isInRange: true,
    });
  });

  it('does not call a weight healthy without knowing the range', () => {
    expect(
      goalStatus([mockWeightGoal], [entry('2027-02-01', 80), entry('2027-01-04', 82.4)], null),
    ).toMatchObject({ kind: 'achieved', nextTargetKg: null, isInRange: false });
  });

  it('keeps a goal achieved after gaining weight again', () => {
    expect(
      status([entry('2027-02-08', 81), entry('2027-02-01', 79.9), entry('2027-01-04', 82.4)]),
    ).toMatchObject({ kind: 'achieved', achievedOn: '2027-02-01' });
  });

  it('follows the newest goal once a new stage starts', () => {
    const next = { id: 'g2', startedOn: '2027-02-01', startKg: 80, targetKg: 76.3 };
    expect(
      status([entry('2027-02-01', 80), entry('2027-01-04', 82.4)], [next, mockWeightGoal]),
    ).toMatchObject({ kind: 'active', targetKg: 76.3, remainingKg: 3.7 });
  });
});

describe('achievedStages', () => {
  it('ignores weights recorded before the goal started', () => {
    expect(
      achievedStages([mockWeightGoal], [entry('2027-01-04', 82.4), entry('2026-12-01', 79)]),
    ).toEqual([]);
  });

  it('does not count a goal that was replaced before being reached', () => {
    const next = { id: 'g2', startedOn: '2027-01-11', startKg: 81.6, targetKg: 78 };
    expect(
      achievedStages(
        [next, mockWeightGoal],
        [entry('2027-02-01', 79.5), entry('2027-01-11', 81.6)],
      ),
    ).toEqual([]);
  });

  it('does not count a goal reached by a weight corrected on the day it was replaced', () => {
    const next = { id: 'g2', startedOn: '2027-01-11', startKg: 81.6, targetKg: 78 };
    expect(
      achievedStages([next, mockWeightGoal], [entry('2027-01-11', 79), entry('2027-01-04', 82.4)]),
    ).toEqual([]);
  });

  it('lists every achieved stage from the oldest to the newest', () => {
    const next = { id: 'g2', startedOn: '2027-02-01', startKg: 80, targetKg: 78 };
    expect(
      achievedStages(
        [next, mockWeightGoal],
        [entry('2027-03-01', 77.9), entry('2027-02-01', 80), entry('2027-01-04', 82.4)],
      ),
    ).toEqual([
      { targetKg: 80, achievedOn: '2027-02-01' },
      { targetKg: 78, achievedOn: '2027-03-01' },
    ]);
  });
});
