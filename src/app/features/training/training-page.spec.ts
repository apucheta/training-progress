import { ComponentFixture, TestBed } from '@angular/core/testing';
import { submitForm, typeInto } from '../../../mocks/form-helpers.mock';
import { createMockTrainingSessionRepository } from '../../../mocks/repositories.mock';
import { today } from '../../domain/local-date';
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

  it('summarizes only the current month', () => {
    expect(fixture.nativeElement.textContent).toContain('Este mes: 1 entrenamiento, 60 min');
  });

  it('saves date, duration and how it felt', async () => {
    typeInto(fixture, 'input[type=number]', '75');
    typeInto(fixture, '[data-testid=feeling]', '5');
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
