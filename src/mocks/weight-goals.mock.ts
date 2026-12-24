import { Profile, WeightGoal } from '../app/domain/models';

export const mockProfile: Profile = { heightCm: 175, customRange: null };

export const mockWeightGoal: WeightGoal = {
  id: 'g1',
  startedOn: '2027-01-04',
  startKg: 82.4,
  targetKg: 80,
};
