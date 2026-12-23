import { TestBed } from '@angular/core/testing';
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
