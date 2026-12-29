import { ComponentFixture, TestBed } from '@angular/core/testing';
import { submitForm, typeInto } from '../../../mocks/form-helpers.mock';
import {
  createMockAuthGateway,
  createMockProfileRepository,
} from '../../../mocks/repositories.mock';
import { AuthGateway, ProfileRepository } from '../../domain/repositories';
import { SettingsPage } from './settings-page';

describe('SettingsPage', () => {
  let profiles: ReturnType<typeof createMockProfileRepository>;
  let auth: ReturnType<typeof createMockAuthGateway>;
  let fixture: ComponentFixture<SettingsPage>;
  const element = () => fixture.nativeElement as HTMLElement;
  const text = () => element().textContent;
  const input = (id: string) => element().querySelector<HTMLInputElement>(`[data-testid=${id}]`)!;
  const open = async () => {
    fixture = TestBed.createComponent(SettingsPage);
    await fixture.whenStable();
  };

  beforeEach(async () => {
    localStorage.clear();
    profiles = createMockProfileRepository();
    auth = createMockAuthGateway();
    TestBed.configureTestingModule({
      providers: [
        { provide: ProfileRepository, useValue: profiles },
        { provide: AuthGateway, useValue: auth },
      ],
    });
    await open();
  });

  afterEach(() => localStorage.clear());

  it('signs out from the account section and explains a failure', async () => {
    const signOut = [...element().querySelectorAll('button')].find(
      (button) => button.textContent.trim() === 'Salir',
    )!;
    expect(text()).toContain('boxer@example.test');
    auth.signOut.mockRejectedValue(new Error('No connection'));
    signOut.click();
    await fixture.whenStable();
    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(text()).toContain('No connection');
  });

  it('shows the stored height and the healthy range', () => {
    expect(input('height').value).toBe('175');
    expect(text()).toContain('56,7 a 76,3 kg');
  });

  it('saves a first height and confirms it', async () => {
    profiles.get.mockResolvedValue(null);
    await open();
    expect(input('height').value).toBe('');
    typeInto(fixture, '[data-testid=height]', '180');
    await submitForm(fixture);
    expect(profiles.save).toHaveBeenCalledWith({ heightCm: 180, customRange: null });
    expect(text()).toContain('Perfil guardado');
  });

  it('rejects a missing height and a height in meters', async () => {
    typeInto(fixture, '[data-testid=height]', '1.75');
    await submitForm(fixture);
    expect(text()).toContain('La altura va en cm, desde 120');
    typeInto(fixture, '[data-testid=height]', '');
    await submitForm(fixture);
    expect(text()).toContain('Falta la altura');
    expect(profiles.save).not.toHaveBeenCalled();
  });

  it('replaces the calculated range and requires both ends in order', async () => {
    typeInto(fixture, '[data-testid=range-min]', '70');
    await submitForm(fixture);
    expect(text()).toContain('Falta el peso hasta');
    typeInto(fixture, '[data-testid=range-max]', '60');
    await submitForm(fixture);
    expect(text()).toContain('Tiene que ser mayor que el peso desde');
    expect(profiles.save).not.toHaveBeenCalled();
    typeInto(fixture, '[data-testid=range-max]', '84');
    await submitForm(fixture);
    expect(profiles.save).toHaveBeenCalledWith({
      heightCm: 175,
      customRange: { minKg: 70, maxKg: 84 },
    });
  });

  it('hides the profile form when it cannot be loaded, so nothing is overwritten', async () => {
    profiles.get.mockRejectedValue(new Error('No connection'));
    await open();
    expect(text()).toContain('No connection');
    expect(element().querySelector('form')).toBeNull();
    expect(element().querySelectorAll('input[type=radio]').length).toBeGreaterThan(1);
  });

  it('keeps the typed height when saving fails', async () => {
    profiles.save.mockRejectedValue(new Error('No connection'));
    typeInto(fixture, '[data-testid=height]', '180');
    await submitForm(fixture);
    expect(text()).toContain('No connection');
    expect(text()).not.toContain('Perfil guardado');
    expect(input('height').value).toBe('180');
  });

  it('chooses the icon and explains how to see it on the home screen', async () => {
    expect(text()).not.toContain('volver a instalarla');
    element().querySelector<HTMLInputElement>('input[value=bike]')!.click();
    await fixture.whenStable();
    expect(text()).toContain('volver a instalarla');
    await open();
    expect(element().querySelector<HTMLInputElement>('input[type=radio]:checked')!.value).toBe(
      'bike',
    );
  });
});
