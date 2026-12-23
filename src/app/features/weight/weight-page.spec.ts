import { ComponentFixture, TestBed } from '@angular/core/testing';
import { submitForm, typeInto } from '../../../mocks/form-helpers.mock';
import { createMockWeightRepository } from '../../../mocks/repositories.mock';
import { today } from '../../domain/local-date';
import { WeightRepository } from '../../domain/repositories';
import { WeightPage } from './weight-page';

describe('WeightPage', () => {
  let repository: ReturnType<typeof createMockWeightRepository>;
  let fixture: ComponentFixture<WeightPage>;
  const text = () => fixture.nativeElement.textContent as string;

  beforeEach(async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    repository = createMockWeightRepository();
    repository.list.mockImplementation(async () => [
      { id: 'w2', measuredOn: '2027-01-11', weightKg: 81.6 },
      { id: 'w1', measuredOn: '2027-01-04', weightKg: 82.4 },
    ]);
    TestBed.configureTestingModule({
      providers: [{ provide: WeightRepository, useValue: repository }],
    });
    fixture = TestBed.createComponent(WeightPage);
    await fixture.whenStable();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('shows the latest weight, the change since the start and the chart', () => {
    expect(text()).toContain('81,6 kg');
    expect(text()).toContain('-0,8 kg desde el 4 ene 2027');
    expect(fixture.nativeElement.querySelector('app-weight-chart svg')).not.toBeNull();
  });

  it('saves the weight for today and reloads the chart', async () => {
    typeInto(fixture, 'input[type=number]', '80.9');
    await submitForm(fixture);
    expect(repository.save).toHaveBeenCalledWith({ measuredOn: today(), weightKg: 80.9 });
    expect(repository.list).toHaveBeenCalledTimes(2);
  });

  it('rejects an empty weight and a future date', async () => {
    typeInto(fixture, 'input[type=date]', '2999-01-01');
    await submitForm(fixture);
    expect(repository.save).not.toHaveBeenCalled();
    expect(text()).toContain('La fecha no puede ser futura');
    expect(text()).toContain('Falta el peso');
  });

  it('keeps the typed weight and shows the reason when saving fails', async () => {
    repository.save.mockRejectedValue(new Error('No connection'));
    typeInto(fixture, 'input[type=number]', '80.9');
    await submitForm(fixture);
    expect(text()).toContain('No connection');
    expect(fixture.nativeElement.querySelector('input[type=number]').value).toBe('80.9');
  });

  describe('left open overnight', () => {
    const resumeOn = async (date: Date) => {
      vi.setSystemTime(date);
      document.dispatchEvent(new Event('visibilitychange'));
      await fixture.whenStable();
    };

    beforeEach(async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2027, 0, 11, 20));
      fixture = TestBed.createComponent(WeightPage);
      await fixture.whenStable();
    });

    afterEach(() => vi.useRealTimers());

    it('saves on the new day instead of replacing the previous one', async () => {
      await resumeOn(new Date(2027, 0, 12, 8));
      typeInto(fixture, 'input[type=number]', '79.9');
      await submitForm(fixture);
      expect(repository.save).toHaveBeenCalledWith({ measuredOn: '2027-01-12', weightKg: 79.9 });
    });

    it('respects a date chosen on purpose', async () => {
      typeInto(fixture, 'input[type=date]', '2027-01-09');
      await resumeOn(new Date(2027, 0, 12, 8));
      typeInto(fixture, 'input[type=number]', '79.9');
      await submitForm(fixture);
      expect(repository.save).toHaveBeenCalledWith({ measuredOn: '2027-01-09', weightKg: 79.9 });
    });
  });
});
