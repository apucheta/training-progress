import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
  createMockAuthGateway,
  createMockCheckInRepository,
  createMockProfileRepository,
  createMockTrainingSessionRepository,
  createMockWeightGoalRepository,
  createMockWeightRepository,
} from '../mocks/repositories.mock';
import { App } from './app';
import { routes } from './app.routes';
import { AuthUser } from './domain/models';
import {
  AuthGateway,
  CheckInRepository,
  ProfileRepository,
  TrainingSessionRepository,
  WeightGoalRepository,
  WeightRepository,
} from './domain/repositories';

describe('App', () => {
  const start = async (user: AuthUser | null, url: string) => {
    const auth = createMockAuthGateway(user);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: AuthGateway, useValue: auth },
        { provide: WeightRepository, useValue: createMockWeightRepository() },
        { provide: WeightGoalRepository, useValue: createMockWeightGoalRepository() },
        { provide: ProfileRepository, useValue: createMockProfileRepository() },
        { provide: CheckInRepository, useValue: createMockCheckInRepository() },
        { provide: TrainingSessionRepository, useValue: createMockTrainingSessionRepository() },
      ],
    });
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    await fixture.whenStable();
    return { auth, router, element: fixture.nativeElement as HTMLElement, fixture };
  };
  const user = { id: 'user-1', email: 'boxer@example.test' };

  it('sends signed-out visitors to the login page without the navigation', async () => {
    const { router, element } = await start(null, '/training');
    expect(router.url).toBe('/login');
    expect(element.querySelector('nav')).toBeNull();
  });

  it('keeps signed-in users away from the login page', async () => {
    const { router } = await start(user, '/login');
    expect(router.url).toBe('/');
  });

  it('returns to the login page when the session ends', async () => {
    const { auth, router, fixture } = await start(user, '/training');
    expect(router.url).toBe('/training');
    expect(fixture.nativeElement.querySelector('header').textContent).not.toContain('Salir');
    auth.user.set(null);
    await fixture.whenStable();
    await vi.waitFor(() => expect(router.url).toBe('/login'));
  });

  it('opens the comparison from the photos and comes back', async () => {
    const { router, element, fixture } = await start(user, '/check-ins');
    const click = async (label: string) => {
      [...element.querySelectorAll('button')]
        .find((button) => button.textContent.includes(label))!
        .click();
      await fixture.whenStable();
    };
    const tabs = [...element.querySelectorAll('nav a')].map((tab) => tab.textContent.trim());
    expect(tabs).toEqual(['Peso', 'Fotos', 'Entrenamientos']);
    await click('Comparar');
    await vi.waitFor(() => expect(router.url).toBe('/check-ins/compare'));
    await fixture.whenStable();
    expect(element.querySelector('nav a.active')!.textContent).toBe('Fotos');
    await click('Volver a Fotos');
    await vi.waitFor(() => expect(router.url).toBe('/check-ins'));
  });
});
