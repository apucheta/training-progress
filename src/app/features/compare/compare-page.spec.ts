import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { mockCheckIns } from '../../../mocks/check-ins.mock';
import {
  createMockCheckInRepository,
  createMockWeightRepository,
} from '../../../mocks/repositories.mock';
import { CheckInRepository, WeightRepository } from '../../domain/repositories';
import { ComparePage } from './compare-page';

describe('ComparePage', () => {
  const render = async (checkIns = [...mockCheckIns].reverse()) => {
    const repository = createMockCheckInRepository();
    repository.list.mockResolvedValue(checkIns);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CheckInRepository, useValue: repository },
        { provide: WeightRepository, useValue: createMockWeightRepository() },
      ],
    });
    const fixture = TestBed.createComponent(ComparePage);
    await fixture.whenStable();
    return { fixture, repository, element: fixture.nativeElement as HTMLElement };
  };

  it('starts with the oldest and newest photos and their weight change', async () => {
    const { element } = await render();
    expect(element.querySelector<HTMLImageElement>('img.before')!.src).toBe(
      mockCheckIns[0].photoUrl,
    );
    expect(element.querySelector<HTMLImageElement>('img:not(.before)')!.src).toBe(
      mockCheckIns[1].photoUrl,
    );
    expect(element.textContent).toContain('82,4 kg → 80,1 kg (-2,3 kg)');
  });

  it('changes the photo when another date is chosen', async () => {
    const { fixture, element } = await render();
    const before = element.querySelector('select')!;
    before.value = 'c2';
    before.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(element.querySelector<HTMLImageElement>('img.before')!.src).toBe(
      mockCheckIns[1].photoUrl,
    );
  });

  it('compares in one direction at a time and keeps the position', async () => {
    const { fixture, element } = await render();
    const clip = () => element.querySelector<HTMLElement>('img.before')!.style.clipPath;
    const pressed = () =>
      [...element.querySelectorAll('[aria-pressed=true]')].map((item) => item.textContent.trim());
    const choose = async (label: string) => {
      [...element.querySelectorAll<HTMLButtonElement>('[aria-pressed]')]
        .find((item) => item.textContent.includes(label))!
        .click();
      await fixture.whenStable();
    };
    const slider = element.querySelector<HTMLInputElement>('input[type=range]')!;
    slider.value = '30';
    slider.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(pressed()).toEqual(['Horizontal']);
    expect(clip()).toMatch(/^inset\(0(px)? 70% 0(px)? 0(px)?\)$/);

    await choose('Vertical');
    expect(pressed()).toEqual(['Vertical']);
    expect(clip()).toMatch(/^inset\(0(px)? 0(px)? 70%( 0(px)?)?\)$/);
    expect(element.querySelectorAll('input[type=range]').length).toBe(1);

    await choose('Horizontal');
    expect(pressed()).toEqual(['Horizontal']);
    expect(clip()).toMatch(/^inset\(0(px)? 70% 0(px)? 0(px)?\)$/);
  });

  it('asks for a second check-in when there is only one', async () => {
    const { element } = await render([mockCheckIns[0]]);
    expect(element.textContent).toContain('al menos dos fotos');
  });

  it('renews expired photo links on resume and keeps the chosen dates', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const { fixture, element, repository } = await render();
      const before = element.querySelector('select')!;
      before.value = 'c2';
      before.dispatchEvent(new Event('change'));
      repository.list.mockResolvedValue(
        [...mockCheckIns]
          .reverse()
          .map((checkIn) => ({ ...checkIn, photoUrl: `${checkIn.photoUrl}?renewed` })),
      );
      vi.setSystemTime(Date.now() + 60 * 60_000);
      document.dispatchEvent(new Event('visibilitychange'));
      await fixture.whenStable();
      expect(element.querySelector<HTMLImageElement>('img.before')!.src).toBe(
        `${mockCheckIns[1].photoUrl}?renewed`,
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
