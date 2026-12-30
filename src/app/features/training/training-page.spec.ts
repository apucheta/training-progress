import { ComponentFixture, TestBed } from '@angular/core/testing';
import { submitForm, typeInto } from '../../../mocks/form-helpers.mock';
import { createMockTrainingSessionRepository } from '../../../mocks/repositories.mock';
import { formatLocalDate, formatMonth, today } from '../../domain/local-date';
import { TrainingSessionRepository } from '../../domain/repositories';
import { TrainingPage } from './training-page';

describe('TrainingPage', () => {
  let repository: ReturnType<typeof createMockTrainingSessionRepository>;
  let fixture: ComponentFixture<TrainingPage>;

  beforeEach(async () => {
    repository = createMockTrainingSessionRepository();
    repository.list.mockResolvedValue([
      {
        id: 't2',
        trainedOn: today(),
        activity: 'Correr',
        durationMinutes: 60,
        feeling: 4,
        note: '',
      },
      {
        id: 't1',
        trainedOn: '2020-01-05',
        activity: 'Boxeo',
        durationMinutes: 45,
        feeling: 3,
        note: '',
      },
    ]);
    TestBed.configureTestingModule({
      providers: [{ provide: TrainingSessionRepository, useValue: repository }],
    });
    fixture = TestBed.createComponent(TrainingPage);
    await fixture.whenStable();
  });

  const element = () => fixture.nativeElement as HTMLElement;
  const feel = async (label = 'Bueno') => {
    [...element().querySelectorAll<HTMLElement>('fieldset label')]
      .find((option) => option.textContent.trim() === label)!
      .querySelector('input')!
      .click();
    await fixture.whenStable();
  };
  const click = async (label: string, index = 0) => {
    [...element().querySelectorAll('button')]
      .filter((button) => button.textContent.trim() === label)
      [index].click();
    await fixture.whenStable();
  };

  it('groups the sessions by month, each with its own total', () => {
    const months = [...element().querySelectorAll('.month')].map((month) => ({
      title: month.querySelector('h2')!.textContent,
      total: month.querySelector('.total')!.textContent,
      sessions: month.querySelectorAll('li').length,
    }));
    expect(months).toEqual([
      { title: formatMonth(today()), total: '1 entrenamiento, 60 min', sessions: 1 },
      { title: 'Enero 2020', total: '1 entrenamiento, 45 min', sessions: 1 },
    ]);
  });

  it('asks how it felt instead of assuming it', async () => {
    expect(element().querySelector('fieldset input:checked')).toBeNull();
    await submitForm(fixture);
    expect(repository.add).not.toHaveBeenCalled();
    expect(element().textContent).toContain('Falta elegir cómo fue');
  });

  it('confirms the saved session', async () => {
    await feel();
    await submitForm(fixture);
    expect(element().querySelector('.saved')!.textContent).toBe(
      `Guardado: Correr, ${formatLocalDate(today())}.`,
    );
    expect(element().querySelector('fieldset input:checked')).toBeNull();
  });

  it('edits a stored session', async () => {
    document.body.append(element());
    await click('Editar', 1);
    expect(document.activeElement?.textContent).toBe('Editar entrenamiento');
    expect(activity().value).toBe('Boxeo');
    expect(element().querySelector<HTMLInputElement>('input[type=date]')!.value).toBe('2020-01-05');
    typeInto(fixture, 'textarea', 'Footwork');
    await submitForm(fixture);
    expect(repository.add).not.toHaveBeenCalled();
    expect(repository.update).toHaveBeenCalledWith('t1', {
      trainedOn: '2020-01-05',
      activity: 'Boxeo',
      durationMinutes: 45,
      feeling: 3,
      note: 'Footwork',
    });
    await fixture.whenStable();
    expect(element().querySelector<HTMLInputElement>('input[type=date]')!.value).toBe(today());
    expect(element().textContent).not.toContain('Editar entrenamiento');
    expect(document.activeElement?.textContent).toContain('Guardar entrenamiento');
    element().remove();
  });

  it('cancels the edition without changes and returns the focus', async () => {
    document.body.append(element());
    await click('Editar', 1);
    await click('Cancelar');
    expect(repository.update).not.toHaveBeenCalled();
    expect(activity().value).toBe('Correr');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Editar Boxeo del 5 ene 2020');
    element().remove();
  });

  it('brings back an unsaved session after editing another one', async () => {
    typeInto(fixture, 'textarea', 'Half written');
    await feel('Duro');
    await click('Editar', 1);
    await click('Cancelar');
    const note = () => element().querySelector('textarea')!.value;
    expect(note()).toBe('Half written');
    expect(element().querySelector('fieldset label:has(:checked)')!.textContent.trim()).toBe(
      'Duro',
    );
    await click('Editar', 1);
    await submitForm(fixture);
    expect(note()).toBe('Half written');
  });

  it('does not open an edition while a session is being saved', async () => {
    let finish = () => {};
    repository.add.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    await feel();
    const submitted = submitForm(fixture);
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element().querySelector<HTMLButtonElement>('[data-edit]')!.disabled).toBe(true);
    });
    finish();
    await submitted;
  });

  it('explains what to do without sessions', async () => {
    repository.list.mockResolvedValue([]);
    fixture = TestBed.createComponent(TrainingPage);
    await fixture.whenStable();
    expect(element().textContent).toContain('Todavía no hay entrenamientos');
  });

  it('saves date, duration and how it felt', async () => {
    typeInto(fixture, 'input[type=number]', '75');
    await feel('Excelente');
    await submitForm(fixture);
    expect(repository.add).toHaveBeenCalledWith({
      trainedOn: today(),
      activity: 'Correr',
      durationMinutes: 75,
      feeling: 5,
      note: '',
    });
  });

  const activity = () =>
    fixture.nativeElement.querySelector('[data-testid=activity]') as HTMLSelectElement;

  it('starts with the activity of the last session and offers the others', () => {
    expect(activity().value).toBe('Correr');
    const labels = [...activity().options].map((option) => option.textContent.trim());
    expect(labels).toEqual(expect.arrayContaining(['Correr', 'Boxeo', 'Gimnasio', 'Otra']));
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('saves a typed activity and keeps it for the next session', async () => {
    typeInto(fixture, '[data-testid=activity]', 'other');
    await fixture.whenStable();
    typeInto(fixture, 'input[type=text]', '  Natacion ');
    await feel();
    await submitForm(fixture);
    expect(repository.add).toHaveBeenCalledWith(expect.objectContaining({ activity: 'Natacion' }));
    await fixture.whenStable();
    expect(activity().value).toBe('Natacion');
    expect(fixture.nativeElement.querySelector('input[type=text]')).toBeNull();
  });

  it('starts with boxing when there are no sessions', async () => {
    repository.list.mockResolvedValue([]);
    fixture = TestBed.createComponent(TrainingPage);
    await fixture.whenStable();
    expect(activity().value).toBe('Boxeo');
  });

  it('rejects a blank activity', async () => {
    typeInto(fixture, '[data-testid=activity]', 'other');
    await fixture.whenStable();
    typeInto(fixture, 'input[type=text]', '   ');
    await submitForm(fixture);
    expect(repository.add).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Falta la actividad');
  });

  it('rejects a duration of zero', async () => {
    typeInto(fixture, 'input[type=number]', '0');
    await submitForm(fixture);
    expect(repository.add).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('No puede ser menor que 1 minuto');
  });
});
