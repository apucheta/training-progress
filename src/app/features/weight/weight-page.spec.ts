import { ComponentFixture, TestBed } from '@angular/core/testing';
import { submitForm, typeInto } from '../../../mocks/form-helpers.mock';
import {
  createMockProfileRepository,
  createMockWeightGoalRepository,
  createMockWeightRepository,
} from '../../../mocks/repositories.mock';
import { mockWeightGoal } from '../../../mocks/weight-goals.mock';
import { today } from '../../domain/local-date';
import {
  ProfileRepository,
  WeightGoalRepository,
  WeightRepository,
} from '../../domain/repositories';
import { WeightPage } from './weight-page';

describe('WeightPage', () => {
  let repository: ReturnType<typeof createMockWeightRepository>;
  let goals: ReturnType<typeof createMockWeightGoalRepository>;
  let profiles: ReturnType<typeof createMockProfileRepository>;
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
    goals = createMockWeightGoalRepository();
    profiles = createMockProfileRepository();
    repository = createMockWeightRepository();
    repository.list.mockImplementation(async () => [
      { id: 'w2', measuredOn: '2027-01-11', weightKg: 81.6 },
      { id: 'w1', measuredOn: '2027-01-04', weightKg: 82.4 },
    ]);
    TestBed.configureTestingModule({
      providers: [
        { provide: WeightRepository, useValue: repository },
        { provide: WeightGoalRepository, useValue: goals },
        { provide: ProfileRepository, useValue: profiles },
      ],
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

  describe('goal', () => {
    const element = () => fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      [...element().querySelectorAll('button')].find((item) => item.textContent.includes(label));
    const open = async () => {
      fixture = TestBed.createComponent(WeightPage);
      await fixture.whenStable();
    };
    const click = async (label: string) => {
      button(label)!.click();
      await fixture.whenStable();
    };
    const achieve = () =>
      repository.list.mockResolvedValue([
        { id: 'w3', measuredOn: '2027-02-01', weightKg: 80 },
        { id: 'w2', measuredOn: '2027-01-11', weightKg: 81.6 },
        { id: 'w1', measuredOn: '2027-01-04', weightKg: 82.4 },
      ]);

    it('sets the weight suggested by the BMI for a first height', async () => {
      profiles.get.mockResolvedValue(null);
      await open();
      document.body.append(element());
      await click('Definir un peso objetivo');
      expect(document.activeElement?.textContent).toBe('Peso objetivo');
      element().remove();
      typeInto(fixture, 'app-goal-form input', '175');
      await fixture.whenStable();
      expect(text()).toContain('56,7 a 76,3 kg');
      await click('Usar el peso sugerido: 76,3 kg');
      goals.list.mockResolvedValue([{ ...mockWeightGoal, targetKg: 76.3 }]);
      await submitForm(fixture);
      expect(profiles.save).toHaveBeenCalledWith({ heightCm: 175, customRange: null });
      expect(goals.add).toHaveBeenCalledWith({
        startedOn: today(),
        startKg: 81.6,
        targetKg: 76.3,
      });
      expect(text()).toContain('Estas a 5,3 kg de tu peso objetivo (76,3 kg)');
      expect(element().querySelector('app-goal-form')).toBeNull();
    });

    it('accepts a custom weight and warns when it is outside the range', async () => {
      await click('Definir un peso objetivo');
      typeInto(fixture, '[data-testid=target]', '50');
      await fixture.whenStable();
      expect(text()).toContain('Ese peso queda fuera de tu rango saludable.');
      typeInto(fixture, '[data-testid=target]', '78');
      await submitForm(fixture);
      expect(text()).not.toContain('Ese peso queda fuera');
      expect(goals.add).toHaveBeenCalledWith(expect.objectContaining({ targetKg: 78 }));
    });

    it('rejects a height in meters and the current weight as target', async () => {
      await click('Definir un peso objetivo');
      typeInto(fixture, 'app-goal-form input', '1.75');
      typeInto(fixture, '[data-testid=target]', '81.6');
      await submitForm(fixture);
      expect(goals.add).not.toHaveBeenCalled();
      expect(profiles.save).not.toHaveBeenCalled();
      expect(text()).toContain('La altura va en cm, desde 120');
      expect(text()).toContain('Ese ya es tu peso actual');
    });

    it('changes only the range without starting a new stage', async () => {
      goals.list.mockResolvedValue([mockWeightGoal]);
      await open();
      await click('Cambiar objetivo');
      typeInto(fixture, 'details div div:first-child input', '70');
      typeInto(fixture, 'details div div:last-child input', '84');
      await submitForm(fixture);
      expect(profiles.save).toHaveBeenCalledWith({
        heightCm: 175,
        customRange: { minKg: 70, maxKg: 84 },
      });
      expect(goals.add).not.toHaveBeenCalled();
    });

    it('encourages after getting closer and does not scold after moving away', async () => {
      goals.list.mockResolvedValue([mockWeightGoal]);
      await open();
      expect(text()).toContain('Estas a 1,6 kg de tu peso objetivo (80 kg)');
      expect(text()).toContain('Vas muy bien: avanzaste 0,8 kg');
      expect(element().querySelector('.milestone')).toBeNull();
      repository.list.mockResolvedValue([
        { id: 'w3', measuredOn: '2027-01-18', weightKg: 82 },
        { id: 'w2', measuredOn: '2027-01-11', weightKg: 81.6 },
      ]);
      await open();
      expect(text()).toContain('Estas a 2,0 kg de tu peso objetivo');
      expect(text()).toContain('Un solo registro dice poco');
    });

    it('marks the achieved stage in green and proposes a new goal above the range', async () => {
      goals.list.mockResolvedValue([mockWeightGoal]);
      achieve();
      await open();
      expect(text()).toContain('Llegaste a tu peso objetivo de 80 kg');
      expect(text()).toContain('Objetivo logrado: 80 kg');
      expect(element().querySelector('path.achieved')!.getAttribute('d')).toMatch(/^M.+L.+L/);
      expect(element().querySelectorAll('.milestone').length).toBe(1);
      await click('Aceptar 76,3 kg');
      expect(goals.add).toHaveBeenCalledWith({ startedOn: today(), startKg: 80, targetKg: 76.3 });
    });

    it('does not accept the proposal twice while the goals reload', async () => {
      goals.list.mockResolvedValue([mockWeightGoal]);
      achieve();
      await open();
      let finish = (_: unknown[]) => {};
      goals.list.mockReturnValue(new Promise((resolve) => (finish = resolve)));
      button('Aceptar')!.click();
      await vi.waitFor(() => expect(goals.list).toHaveBeenCalledTimes(3));
      fixture.detectChanges();
      button('Aceptar')?.click();
      finish([mockWeightGoal]);
      await fixture.whenStable();
      expect(goals.add).toHaveBeenCalledTimes(1);
    });

    it('rejects a target that is the current weight once rounded', async () => {
      await click('Definir un peso objetivo');
      typeInto(fixture, '[data-testid=target]', '81.601');
      await submitForm(fixture);
      expect(profiles.save).not.toHaveBeenCalled();
      expect(text()).toContain('Ese ya es tu peso actual');
    });

    it('shows the stored range after cancelling a goal that failed to save', async () => {
      goals.add.mockRejectedValue(new Error('No connection'));
      await click('Definir un peso objetivo');
      typeInto(fixture, '[data-testid=target]', '78');
      await submitForm(fixture);
      expect(text()).toContain('No connection');
      const calls = profiles.get.mock.calls.length;
      await click('Cancelar');
      expect(profiles.get).toHaveBeenCalledTimes(calls + 1);
    });

    it('changes only the height after achieving a healthy goal', async () => {
      goals.list.mockResolvedValue([mockWeightGoal]);
      profiles.get.mockResolvedValue({ heightCm: 185, customRange: null });
      achieve();
      await open();
      await click('Cambiar objetivo');
      typeInto(fixture, 'app-goal-form input', '184');
      await submitForm(fixture);
      expect(profiles.save).toHaveBeenCalledWith({ heightCm: 184, customRange: null });
      expect(goals.add).not.toHaveBeenCalled();
    });

    it('needs a target for the first goal', async () => {
      profiles.get.mockResolvedValue(null);
      await open();
      await click('Definir un peso objetivo');
      typeInto(fixture, 'app-goal-form input', '175');
      await submitForm(fixture);
      expect(profiles.save).not.toHaveBeenCalled();
      expect(text()).toContain('Falta el peso');
    });

    it('proposes nothing when the achieved weight is healthy', async () => {
      goals.list.mockResolvedValue([mockWeightGoal]);
      profiles.get.mockResolvedValue({ heightCm: 185, customRange: null });
      achieve();
      await open();
      expect(text()).toContain('Gran trabajo');
      expect(button('Aceptar')).toBeUndefined();
      expect(button('Cambiar objetivo')).toBeDefined();
    });

    it('keeps the weights usable when the goals cannot be loaded', async () => {
      goals.list.mockRejectedValue(new Error('No goals'));
      await open();
      expect(text()).toContain('No goals');
      expect(text()).toContain('81,6 kg');
      expect(button('Definir un peso objetivo')).toBeUndefined();
    });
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
