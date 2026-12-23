import { TestBed } from '@angular/core/testing';
import {
  createMockCheckInRepository,
  createMockWeightRepository,
} from '../../mocks/repositories.mock';
import { CheckInSaver } from './check-in-saver';
import { CheckInRepository, WeightRepository } from './repositories';

describe('CheckInSaver', () => {
  const photo = new Blob(['photo'], { type: 'image/jpeg' });
  let weights: ReturnType<typeof createMockWeightRepository>;
  let checkIns: ReturnType<typeof createMockCheckInRepository>;
  let saver: CheckInSaver;

  beforeEach(() => {
    weights = createMockWeightRepository();
    checkIns = createMockCheckInRepository();
    TestBed.configureTestingModule({
      providers: [
        { provide: WeightRepository, useValue: weights },
        { provide: CheckInRepository, useValue: checkIns },
      ],
    });
    saver = TestBed.inject(CheckInSaver);
  });

  it('stores the weight for the check-in date and the photo with its note', async () => {
    await saver.save({ takenOn: '2027-01-04', weightKg: 82.4, note: 'Day one', photo });
    expect(weights.save).toHaveBeenCalledWith({ measuredOn: '2027-01-04', weightKg: 82.4 });
    expect(checkIns.create).toHaveBeenCalledWith({ takenOn: '2027-01-04', note: 'Day one', photo });
  });

  it('does not create the check-in when the weight cannot be stored', async () => {
    weights.save.mockRejectedValue(new Error('offline'));
    await expect(
      saver.save({ takenOn: '2027-01-04', weightKg: 82.4, note: '', photo }),
    ).rejects.toThrow('offline');
    expect(checkIns.create).not.toHaveBeenCalled();
  });
});
