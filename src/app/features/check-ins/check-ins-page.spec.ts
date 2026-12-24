import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  createMockCheckInRepository,
  createMockProfileRepository,
  createMockWeightGoalRepository,
  createMockWeightRepository,
} from '../../../mocks/repositories.mock';
import { mockWeightGoal } from '../../../mocks/weight-goals.mock';
import {
  CheckInRepository,
  ProfileRepository,
  WeightGoalRepository,
  WeightRepository,
} from '../../domain/repositories';
import { CheckInForm } from './check-in-form';
import { By } from '@angular/platform-browser';
import { CheckInsPage } from './check-ins-page';

describe('CheckInsPage', () => {
  let goals: ReturnType<typeof createMockWeightGoalRepository>;
  let fixture: ComponentFixture<CheckInsPage>;
  const text = () => fixture.nativeElement.textContent as string;
  const savePhoto = async () => {
    fixture.nativeElement.querySelector('.title button').click();
    await fixture.whenStable();
    fixture.debugElement.query(By.directive(CheckInForm)).componentInstance.saved.emit();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    goals = createMockWeightGoalRepository();
    const weights = createMockWeightRepository();
    weights.list.mockResolvedValue([{ id: 'w2', measuredOn: '2027-01-11', weightKg: 81.6 }]);
    TestBed.configureTestingModule({
      providers: [
        { provide: CheckInRepository, useValue: createMockCheckInRepository() },
        { provide: WeightRepository, useValue: weights },
        { provide: WeightGoalRepository, useValue: goals },
        { provide: ProfileRepository, useValue: createMockProfileRepository() },
      ],
    });
    fixture = TestBed.createComponent(CheckInsPage);
    await fixture.whenStable();
  });

  it('shows the distance to the goal after saving a photo', async () => {
    goals.list.mockResolvedValue([mockWeightGoal]);
    expect(text()).not.toContain('peso objetivo');
    await savePhoto();
    await vi.waitFor(() => expect(text()).toContain('Estas a 1,6 kg de tu peso objetivo (80 kg)'));
  });

  it('closes the form after saving even when the goal cannot be loaded', async () => {
    goals.list.mockRejectedValue(new Error('No goals'));
    await savePhoto();
    expect(fixture.nativeElement.querySelector('app-check-in-form')).toBeNull();
    expect(text()).not.toContain('No goals');
  });
});
