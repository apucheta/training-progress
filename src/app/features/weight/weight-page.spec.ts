import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { submitForm, typeInto } from '../../../mocks/form-helpers.mock';
import {
  createMockProfileRepository,
  createMockTrainingSessionRepository,
  createMockWeightGoalRepository,
  createMockWeightRepository,
} from '../../../mocks/repositories.mock';
import { mockWeightGoal } from '../../../mocks/weight-goals.mock';
import { fromDayNumber, toDayNumber, today } from '../../domain/local-date';
import {
  ProfileRepository,
  TrainingSessionRepository,
  WeightGoalRepository,
  WeightRepository,
} from '../../domain/repositories';
import { WeightPage } from './weight-page';

describe('WeightPage', () => {
  let repository: ReturnType<typeof createMockWeightRepository>;
  let goals: ReturnType<typeof createMockWeightGoalRepository>;
  let profiles: ReturnType<typeof createMockProfileRepository>;
  let trainings: ReturnType<typeof createMockTrainingSessionRepository>;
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
    trainings = createMockTrainingSessionRepository();
    repository = createMockWeightRepository();
    repository.list.mockImplementation(async () => [
      { id: 'w2', measuredOn: '2027-01-11', weightKg: 81.6 },
      { id: 'w1', measuredOn: '2027-01-04', weightKg: 82.4 },
    ]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: WeightRepository, useValue: repository },
        { provide: WeightGoalRepository, useValue: goals },
        { provide: ProfileRepository, useValue: profiles },
        { provide: TrainingSessionRepository, useValue: trainings },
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

  describe('training calendar', () => {
    const calendar = () =>
      fixture.nativeElement.querySelector('app-training-calendar') as HTMLElement | null;
    const session = (id: string, trainedOn: string) => ({
      id,
      trainedOn,
      activity: 'Boxeo',
      durationMinutes: 60,
      feeling: 4 as const,
      note: '',
    });
    const daysAgo = (days: number) => fromDayNumber(toDayNumber(today()) - days);
    const openWith = async (sessions: ReturnType<typeof session>[]) => {
      trainings.list.mockResolvedValue(sessions);
      fixture = TestBed.createComponent(WeightPage);
      await fixture.whenStable();
    };

    it('comes before the weight form with the trained days filled in', async () => {
      await openWith([session('a', today()), session('b', daysAgo(7)), session('c', daysAgo(90))]);
      const form = fixture.nativeElement.querySelector('form') as HTMLElement;
      expect(calendar()!.compareDocumentPosition(form)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(calendar()!.querySelector('h2')!.textContent).toBe('2 entrenamientos en 8 semanas');
      expect(calendar()!.querySelectorAll('.day').length).toBe(28);
      expect(calendar()!.querySelectorAll('.trained').length).toBe(2);
      expect(calendar()!.querySelector('[aria-current=date]')!.textContent).toContain(
        ', entrenaste: Boxeo',
      );
    });

    it('speaks of this week to someone who has just started', async () => {
      await openWith([session('a', today())]);
      expect(calendar()!.querySelector('h2')!.textContent).toBe('1 entrenamiento esta semana');
    });

    it('recalls the last training after a long break, without scolding', async () => {
      await openWith([session('a', '2025-08-04')]);
      expect(calendar()!.textContent).toContain('Último entrenamiento: 4 ago 2025');
      expect(calendar()!.textContent).toContain('El próximo queda marcado en verde');
    });

    it('leads to the first training when there is none', async () => {
      await openWith([]);
      expect(calendar()!.textContent).toContain('Todavía no hay entrenamientos');
      expect(calendar()!.querySelector('a')!.getAttribute('href')).toBe('/training');
    });

    it('does not claim an empty calendar when the trainings cannot be loaded', async () => {
      trainings.list.mockRejectedValue(new Error('No connection'));
      fixture = TestBed.createComponent(WeightPage);
      await fixture.whenStable();
      expect(calendar()).toBeNull();
      expect(text()).toContain('No connection');
      expect(text()).toContain('81,6 kg');
      trainings.list.mockResolvedValue([session('a', today())]);
      const retry = [...fixture.nativeElement.querySelectorAll('button')].find(
        (button: HTMLElement) => button.textContent!.includes('Reintentar'),
      ) as HTMLElement;
      retry.click();
      await fixture.whenStable();
      expect(calendar()!.querySelectorAll('.trained').length).toBe(1);
    });
  });

  it('puts the weight form before the progress', () => {
    const form = fixture.nativeElement.querySelector('form') as HTMLElement;
    const progress = fixture.nativeElement.querySelector('app-weight-chart') as HTMLElement;
    expect(form.getAttribute('aria-label')).toBe('Registrar peso');
    expect(form.compareDocumentPosition(progress)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('confirms the saved weight next to the form until another one is typed', async () => {
    const notice = fixture.nativeElement.querySelector('.saved') as HTMLElement;
    expect(notice.getAttribute('role')).toBe('status');
    expect(notice.textContent).toBe('');
    typeInto(fixture, 'input[type=date]', '2026-12-01');
    typeInto(fixture, 'input[type=number]', '80.9');
    await submitForm(fixture);
    expect(notice.textContent).toBe('Guardado: 80,9 kg, 1 dic 2026.');
    typeInto(fixture, 'input[type=number]', '80');
    await fixture.whenStable();
    expect(notice.textContent).toBe('');
  });

  it('warns before replacing the weight of a day', async () => {
    expect(text()).not.toContain('se reemplaza');
    typeInto(fixture, 'input[type=date]', '2027-01-11');
    await fixture.whenStable();
    expect(text()).toContain('El 11 ene 2027 ya tiene 81,6 kg. Al guardar se reemplaza.');
  });

  it('warns about a possible replacement when the weights cannot be loaded', async () => {
    repository.list.mockRejectedValue(new Error('No connection'));
    fixture = TestBed.createComponent(WeightPage);
    await fixture.whenStable();
    expect(text()).not.toContain('se reemplaza');
    typeInto(fixture, 'input[type=number]', '80');
    await fixture.whenStable();
    expect(text()).toContain('Si ese día ya tiene un peso, al guardar se reemplaza.');
  });

  it('marks the wrong field, links its message and moves the focus to it', async () => {
    document.body.append(fixture.nativeElement);
    const weight = fixture.nativeElement.querySelector('input[type=number]') as HTMLInputElement;
    expect(weight.getAttribute('aria-invalid')).toBeNull();
    await submitForm(fixture);
    expect(weight.getAttribute('aria-invalid')).toBe('true');
    const message = document.getElementById(weight.getAttribute('aria-describedby')!);
    expect(message!.textContent).toBe('Falta el peso');
    expect(document.activeElement).toBe(weight);
    typeInto(fixture, 'input[type=number]', '80');
    await fixture.whenStable();
    expect(weight.getAttribute('aria-invalid')).toBeNull();
    expect(weight.getAttribute('aria-describedby')).toBeNull();
    fixture.nativeElement.remove();
  });

  it('says that it is saving', async () => {
    let finish = () => {};
    repository.save.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    typeInto(fixture, 'input[type=number]', '80.9');
    const submitted = submitForm(fixture);
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[type=submit]').textContent).toContain(
        'Guardando…',
      );
    });
    finish();
    await submitted;
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[type=submit]').textContent).toContain(
      'Guardar peso',
    );
  });

  it('suggests the next steps instead of a chart with a single weight', async () => {
    repository.list.mockResolvedValue([{ id: 'w1', measuredOn: '2027-01-04', weightKg: 82.4 }]);
    profiles.get.mockResolvedValue(null);
    fixture = TestBed.createComponent(WeightPage);
    await fixture.whenStable();
    expect(text()).toContain('82,4 kg');
    expect(fixture.nativeElement.querySelector('app-weight-chart')).toBeNull();
    const steps = fixture.nativeElement.querySelector('.steps') as HTMLElement;
    expect(steps.textContent).toContain('Con el segundo peso aparece el gráfico');
    expect([...steps.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual([
      '/settings',
      '/check-ins',
      '/training',
    ]);
  });

  it('explains how to start without any weight', async () => {
    repository.list.mockResolvedValue([]);
    fixture = TestBed.createComponent(WeightPage);
    await fixture.whenStable();
    expect(text()).toContain('Cargar el peso de hoy para empezar');
    expect(fixture.nativeElement.querySelector('.steps a[href="/check-ins"]')).not.toBeNull();
  });

  it('offers to try again when the weights cannot be loaded', async () => {
    repository.list.mockRejectedValue(new Error('No connection'));
    fixture = TestBed.createComponent(WeightPage);
    await fixture.whenStable();
    expect(text()).toContain('No connection');
    expect(fixture.nativeElement.querySelector('.steps')).toBeNull();
    repository.list.mockResolvedValue([{ id: 'w1', measuredOn: '2027-01-04', weightKg: 82.4 }]);
    fixture.nativeElement.querySelector('app-load-error button').click();
    await fixture.whenStable();
    await vi.waitFor(() => expect(text()).toContain('82,4 kg'));
    expect(text()).not.toContain('No connection');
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

    it('sets the weight suggested by the BMI for the height of the profile', async () => {
      document.body.append(element());
      await click('Definir un peso objetivo');
      expect(document.activeElement?.textContent).toBe('Peso objetivo');
      element().remove();
      expect(text()).toContain('56,7 a 76,3 kg');
      await click('Usar el peso sugerido: 76,3 kg');
      goals.list.mockResolvedValue([{ ...mockWeightGoal, targetKg: 76.3 }]);
      await submitForm(fixture, 'app-goal-form form');
      expect(goals.add).toHaveBeenCalledWith({
        startedOn: today(),
        startKg: 81.6,
        targetKg: 76.3,
      });
      expect(profiles.save).not.toHaveBeenCalled();
      expect(text()).toContain('Estás a 5,3 kg de tu peso objetivo (76,3 kg)');
      expect(element().querySelector('app-goal-form')).toBeNull();
    });

    it('sends to the settings for the height and still accepts a custom weight', async () => {
      profiles.get.mockResolvedValue(null);
      await open();
      await click('Definir un peso objetivo');
      expect(element().querySelector('app-goal-form a')!.getAttribute('href')).toBe('/settings');
      expect(button('Usar el peso sugerido')).toBeUndefined();
      await submitForm(fixture, 'app-goal-form form');
      expect(text()).toContain('Falta el peso objetivo');
      typeInto(fixture, '[data-testid=target]', '78');
      await submitForm(fixture, 'app-goal-form form');
      expect(goals.add).toHaveBeenCalledWith(expect.objectContaining({ targetKg: 78 }));
    });

    it('asks for the height before calling an achieved weight healthy', async () => {
      goals.list.mockResolvedValue([mockWeightGoal]);
      profiles.get.mockResolvedValue(null);
      achieve();
      await open();
      expect(text()).toContain('Llegaste a tu peso objetivo de 80 kg');
      expect(text()).not.toContain('Estás en tu rango saludable');
      expect(element().querySelector('a[href="/settings"]')).not.toBeNull();
    });

    it('keeps the current stage when the same target is saved again', async () => {
      goals.list.mockResolvedValue([mockWeightGoal]);
      await open();
      await click('Cambiar objetivo');
      await submitForm(fixture, 'app-goal-form form');
      expect(goals.add).not.toHaveBeenCalled();
      expect(element().querySelector('app-goal-form')).toBeNull();
    });

    it('keeps the typed target when the goal cannot be saved', async () => {
      goals.add.mockRejectedValue(new Error('No connection'));
      await click('Definir un peso objetivo');
      typeInto(fixture, '[data-testid=target]', '78');
      await submitForm(fixture, 'app-goal-form form');
      expect(text()).toContain('No connection');
      expect(element().querySelector<HTMLInputElement>('[data-testid=target]')!.value).toBe('78');
    });

    it('accepts a custom weight and warns when it is outside the range', async () => {
      await click('Definir un peso objetivo');
      typeInto(fixture, '[data-testid=target]', '50');
      await fixture.whenStable();
      expect(text()).toContain('Ese peso queda fuera de tu rango saludable.');
      typeInto(fixture, '[data-testid=target]', '78');
      await submitForm(fixture, 'app-goal-form form');
      expect(text()).not.toContain('Ese peso queda fuera');
      expect(goals.add).toHaveBeenCalledWith(expect.objectContaining({ targetKg: 78 }));
    });

    it('encourages after getting closer and does not scold after moving away', async () => {
      goals.list.mockResolvedValue([mockWeightGoal]);
      await open();
      expect(text()).toContain('Estás a 1,6 kg de tu peso objetivo (80 kg)');
      expect(text()).toContain('Vas muy bien: avanzaste 0,8 kg');
      expect(element().querySelector('.milestone')).toBeNull();
      repository.list.mockResolvedValue([
        { id: 'w3', measuredOn: '2027-01-18', weightKg: 82 },
        { id: 'w2', measuredOn: '2027-01-11', weightKg: 81.6 },
      ]);
      await open();
      expect(text()).toContain('Estás a 2,0 kg de tu peso objetivo');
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

    it('opens an empty form to choose another target instead of the proposed one', async () => {
      goals.list.mockResolvedValue([mockWeightGoal]);
      achieve();
      await open();
      await click('Elegir otro');
      expect(element().querySelector<HTMLInputElement>('[data-testid=target]')!.value).toBe('');
      expect(button('Usar el peso sugerido')).toBeUndefined();
    });

    it('removes the active goal and the ones it replaced, but not the achieved ones', async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
      goals.list.mockResolvedValue([
        { id: 'g3', startedOn: '2027-02-01', startKg: 80, targetKg: 76 },
        { id: 'g2', startedOn: '2027-02-01', startKg: 80, targetKg: 77 },
        mockWeightGoal,
      ]);
      achieve();
      await open();
      await click('Cambiar objetivo');
      await click('Quitar objetivo');
      expect(goals.remove).not.toHaveBeenCalled();
      confirm.mockReturnValue(true);
      goals.remove.mockImplementation(async () => {
        goals.list.mockResolvedValue([mockWeightGoal]);
      });
      await click('Quitar objetivo');
      expect(goals.remove).toHaveBeenCalledWith(['g3', 'g2']);
      await vi.waitFor(() => expect(text()).toContain('Llegaste a tu peso objetivo de 80 kg'));
      expect(element().querySelector('app-goal-form')).toBeNull();
      confirm.mockRestore();
    });

    it('keeps a goal reached by a weight that was not on the screen yet', async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
      goals.list.mockResolvedValue([mockWeightGoal]);
      await open();
      await click('Cambiar objetivo');
      achieve();
      await click('Quitar objetivo');
      expect(goals.remove).not.toHaveBeenCalled();
      await vi.waitFor(() => expect(text()).toContain('Llegaste a tu peso objetivo de 80 kg'));
      confirm.mockRestore();
    });

    it('does not offer to remove a goal that does not exist', async () => {
      await click('Definir un peso objetivo');
      expect(button('Quitar objetivo')).toBeUndefined();
    });

    it('returns the focus to the button after cancelling the goal', async () => {
      document.body.append(element());
      await click('Definir un peso objetivo');
      await click('Cancelar');
      expect(document.activeElement?.textContent).toContain('Definir un peso objetivo');
      element().remove();
    });

    it('shows the healthy range with its numbers in the chart', () => {
      expect(element().querySelector('.legend')!.textContent).toContain(
        'Rango saludable: 56,7 a 76,3 kg',
      );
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
      await submitForm(fixture, 'app-goal-form form');
      expect(goals.add).not.toHaveBeenCalled();
      expect(text()).toContain('Ese ya es tu peso actual');
    });

    it('proposes nothing when the achieved weight is healthy', async () => {
      goals.list.mockResolvedValue([mockWeightGoal]);
      profiles.get.mockResolvedValue({ heightCm: 185, customRange: null });
      achieve();
      await open();
      expect(text()).toContain('Estás en tu rango saludable');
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
