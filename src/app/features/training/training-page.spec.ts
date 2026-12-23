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
      { id: 't2', trainedOn: today(), durationMinutes: 60, feeling: 4, note: '' },
      { id: 't1', trainedOn: '2020-01-05', durationMinutes: 45, feeling: 3, note: '' },
    ]);
    TestBed.configureTestingModule({
      providers: [{ provide: TrainingSessionRepository, useValue: repository }],
    });
    fixture = TestBed.createComponent(TrainingPage);
    await fixture.whenStable();
  });

  it('summarizes only the current month', () => {
    expect(fixture.nativeElement.textContent).toContain('Este mes: 1 clase, 60 min');
  });

  it('saves date, duration and how it felt', async () => {
    typeInto(fixture, 'input[type=number]', '75');
    typeInto(fixture, 'select', '5');
    await submitForm(fixture);
    expect(repository.add).toHaveBeenCalledWith({
      trainedOn: today(),
      durationMinutes: 75,
      feeling: 5,
      note: '',
    });
  });

  it('rejects a duration of zero', async () => {
    typeInto(fixture, 'input[type=number]', '0');
    await submitForm(fixture);
    expect(repository.add).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('No puede ser menor que 1 minuto');
  });
});
