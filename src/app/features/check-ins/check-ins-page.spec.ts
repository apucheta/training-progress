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
import { provideRouter } from '@angular/router';
import { mockCheckIns } from '../../../mocks/check-ins.mock';
import { CheckInsPage } from './check-ins-page';

describe('CheckInsPage', () => {
  let checkIns: ReturnType<typeof createMockCheckInRepository>;
  let goals: ReturnType<typeof createMockWeightGoalRepository>;
  let fixture: ComponentFixture<CheckInsPage>;
  const text = () => fixture.nativeElement.textContent as string;
  const button = (label: string) =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find((item) =>
      item.textContent.includes(label),
    );
  const savePhoto = async (hasWeight = true) => {
    button('Nueva foto')!.click();
    await fixture.whenStable();
    fixture.debugElement
      .query(By.directive(CheckInForm))
      .componentInstance.saved.emit({ takenOn: '2027-02-08', hasWeight });
    await fixture.whenStable();
  };

  beforeEach(async () => {
    checkIns = createMockCheckInRepository();
    goals = createMockWeightGoalRepository();
    const weights = createMockWeightRepository();
    weights.list.mockResolvedValue([{ id: 'w2', measuredOn: '2027-01-11', weightKg: 81.6 }]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CheckInRepository, useValue: checkIns },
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
    await vi.waitFor(() => expect(text()).toContain('Estás a 1,6 kg de tu peso objetivo (80 kg)'));
  });

  it('confirms the photo, and leaves the goal out when no weight was saved', async () => {
    goals.list.mockResolvedValue([mockWeightGoal]);
    await savePhoto(false);
    expect(fixture.nativeElement.querySelector('.saved').textContent).toBe(
      'Foto guardada: 8 feb 2027.',
    );
    expect(text()).not.toContain('peso objetivo');
    button('Nueva foto')!.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.saved').textContent).toBe('');
  });

  it('edits one photo and returns the focus to its button after cancelling', async () => {
    document.body.append(fixture.nativeElement);
    button('Editar')!.click();
    await fixture.whenStable();
    expect(document.activeElement?.textContent.trim()).toBe('Editar foto');
    expect(fixture.nativeElement.querySelector('form input[type=date]').value).toBe('2027-01-04');
    button('Cancelar')!.click();
    await fixture.whenStable();
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Editar la foto del 4 ene 2027',
    );
    button('Nueva foto')!.click();
    await fixture.whenStable();
    expect(document.activeElement?.textContent.trim()).toBe('Nueva foto');
    button('Cancelar')!.click();
    await fixture.whenStable();
    expect(document.activeElement?.textContent).toContain('Nueva foto');
    fixture.nativeElement.remove();
  });

  it('moves the focus next to the confirmation after saving an edited photo', async () => {
    document.body.append(fixture.nativeElement);
    button('Editar')!.click();
    await fixture.whenStable();
    fixture.debugElement
      .query(By.directive(CheckInForm))
      .componentInstance.saved.emit({ takenOn: '2027-01-04', hasWeight: false });
    await fixture.whenStable();
    expect(document.activeElement?.textContent).toContain('Nueva foto');
    fixture.nativeElement.remove();
  });

  it('gives advice for the first photo', async () => {
    checkIns.list.mockResolvedValue([]);
    fixture = TestBed.createComponent(CheckInsPage);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('.tips li').length).toBeGreaterThan(2);
  });

  it('offers to try again when the photos cannot be loaded', async () => {
    checkIns.list.mockRejectedValue(new Error('No connection'));
    fixture = TestBed.createComponent(CheckInsPage);
    await fixture.whenStable();
    expect(text()).toContain('No connection');
    checkIns.list.mockResolvedValue(mockCheckIns);
    button('Reintentar')!.click();
    await vi.waitFor(() => expect(text()).toContain('4 ene 2027'));
  });

  it('hides every photo behind an eye until it is touched', async () => {
    const photos = () =>
      [...(fixture.nativeElement as HTMLElement).querySelectorAll('img')].map(({ src }) => src);
    const eyes = () => [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
        'app-eye-toggle button',
      ),
    ];
    expect(photos()).toEqual([]);
    expect(eyes().map((eye) => eye.getAttribute('aria-label'))).toEqual([
      'Mostrar la foto del 4 ene 2027',
      'Mostrar la foto del 1 feb 2027',
    ]);

    eyes()[0].click();
    await fixture.whenStable();
    expect(photos()).toEqual([mockCheckIns[0].photoUrl]);
    expect(eyes()[0].getAttribute('aria-label')).toBe('Ocultar la foto del 4 ene 2027');

    eyes()[0].click();
    await fixture.whenStable();
    expect(photos()).toEqual([]);
  });

  it('offers to compare with two photos, but not while adding another one', async () => {
    expect(button('Comparar')).toBeDefined();
    button('Nueva foto')!.click();
    await fixture.whenStable();
    expect(button('Comparar')).toBeUndefined();
  });

  it('does not offer to compare a single photo until the second one is saved', async () => {
    checkIns.list.mockResolvedValue([mockCheckIns[0]]);
    fixture = TestBed.createComponent(CheckInsPage);
    await fixture.whenStable();
    expect(button('Comparar')).toBeUndefined();
    checkIns.list.mockResolvedValue(mockCheckIns);
    await savePhoto();
    await vi.waitFor(() => expect(button('Comparar')).toBeDefined());
  });

  it('closes the form after saving even when the goal cannot be loaded', async () => {
    goals.list.mockRejectedValue(new Error('No goals'));
    await savePhoto();
    expect(fixture.nativeElement.querySelector('app-check-in-form')).toBeNull();
    expect(text()).not.toContain('No goals');
  });
});
