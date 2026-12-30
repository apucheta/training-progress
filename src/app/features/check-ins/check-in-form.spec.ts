import { ComponentFixture, TestBed } from '@angular/core/testing';
import { submitForm, typeInto } from '../../../mocks/form-helpers.mock';
import { mockCheckIns } from '../../../mocks/check-ins.mock';
import { createMockWeightRepository } from '../../../mocks/repositories.mock';
import { PhotoProcessor } from '../../data/photo-processor';
import { CheckInSaver } from '../../domain/check-in-saver';
import { today } from '../../domain/local-date';
import { WeightRepository } from '../../domain/repositories';
import { CheckInForm } from './check-in-form';

describe('CheckInForm', () => {
  const photo = new Blob(['photo'], { type: 'image/jpeg' });
  const track = { stop: vi.fn() };
  let saver: { save: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> };
  const captureFrame = vi.fn();
  let weights: ReturnType<typeof createMockWeightRepository>;
  let fixture: ComponentFixture<CheckInForm>;
  const element = () => fixture.nativeElement as HTMLElement;
  const click = async (label: string) => {
    [...element().querySelectorAll('button')]
      .find((button) => button.textContent?.trim() === label)!
      .click();
    await fixture.whenStable();
  };
  const choosePhoto = async () => {
    const picker = element().querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(picker, 'files', { value: [photo] });
    picker.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    track.stop.mockClear();
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [track] }) },
    });
    weights = createMockWeightRepository();
    captureFrame.mockReset().mockResolvedValue(photo);
    saver = {
      save: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: CheckInSaver, useValue: saver },
        { provide: WeightRepository, useValue: weights },
        {
          provide: PhotoProcessor,
          useValue: { toJpeg: vi.fn().mockResolvedValue(photo), captureFrame },
        },
      ],
    });
    fixture = TestBed.createComponent(CheckInForm);
    fixture.componentRef.setInput('previousPhotoUrl', 'https://photos.test/previous.jpg');
    await fixture.whenStable();
  });

  it('asks for the photo next to its buttons, together with the other errors', async () => {
    document.body.append(element());
    typeInto(fixture, 'input[type=date]', '');
    await submitForm(fixture);
    expect(saver.save).not.toHaveBeenCalled();
    expect(element().textContent).toContain('Falta la fecha');
    expect(element().querySelector('app-camera-capture + .error')!.textContent).toBe(
      'Falta la foto',
    );
    expect(document.activeElement?.textContent).toBe('Sacar una foto');
    await choosePhoto();
    expect(element().textContent).not.toContain('Falta la foto');
    element().remove();
  });

  it('saves a photo without a weight', async () => {
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    await choosePhoto();
    await submitForm(fixture);
    expect(saver.save).toHaveBeenCalledWith({ takenOn: today(), weightKg: null, note: '', photo });
    expect(saved).toHaveBeenCalledWith({ takenOn: today(), hasWeight: false });
  });

  it('tells the weight of that day and warns before replacing it', async () => {
    expect(element().textContent).not.toContain('Ese día');
    typeInto(fixture, 'input[type=date]', '2027-01-11');
    await fixture.whenStable();
    expect(element().textContent).toContain('Ese día ya tiene 81,6 kg. No hace falta cargarlo.');
    typeInto(fixture, 'input[type=number]', '81');
    await fixture.whenStable();
    expect(element().textContent).toContain('Ese día ya tiene 81,6 kg. Al guardar se reemplaza.');
  });

  it('warns about a possible replacement when the weights cannot be loaded', async () => {
    weights.list.mockRejectedValue(new Error('No connection'));
    fixture = TestBed.createComponent(CheckInForm);
    await fixture.whenStable();
    typeInto(fixture, 'input[type=number]', '81');
    await fixture.whenStable();
    expect(element().textContent).toContain(
      'Si ese día ya tiene un peso, al guardar se reemplaza.',
    );
  });

  it('moves the focus to the capture button when the camera is open', async () => {
    document.body.append(element());
    await click('Sacar una foto');
    await submitForm(fixture);
    expect(document.activeElement?.textContent).toBe('Capturar');
    element().remove();
  });

  it('says that it is saving while the photo is uploaded', async () => {
    let finish = () => {};
    saver.save.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    await choosePhoto();
    const submitted = submitForm(fixture);
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element().querySelector('[type=submit]')!.textContent).toContain('Guardando…');
    });
    finish();
    await submitted;
  });

  it('asks before discarding a new photo, but not an empty form', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const cancelled = vi.fn();
    fixture.componentInstance.cancelled.subscribe(cancelled);
    await click('Cancelar');
    expect(confirm).not.toHaveBeenCalled();
    expect(cancelled).toHaveBeenCalledTimes(1);
    await choosePhoto();
    await click('Cancelar');
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(cancelled).toHaveBeenCalledTimes(1);
    confirm.mockReturnValue(true);
    await click('Cancelar');
    expect(cancelled).toHaveBeenCalledTimes(2);
    confirm.mockRestore();
  });

  it('edits a stored check-in without asking for another photo', async () => {
    fixture.componentRef.setInput('checkIn', mockCheckIns[0]);
    await fixture.whenStable();
    expect(element().querySelector('app-camera-capture')).toBeNull();
    expect(element().querySelector<HTMLInputElement>('input[type=date]')!.value).toBe('2027-01-04');
    typeInto(fixture, 'input[type=date]', '2026-12-01');
    typeInto(fixture, 'textarea', 'Guard up');
    await submitForm(fixture);
    expect(saver.save).not.toHaveBeenCalled();
    expect(saver.update).toHaveBeenCalledWith('c1', {
      takenOn: '2026-12-01',
      weightKg: null,
      note: 'Guard up',
    });
  });

  it('saves photo, weight and note together', async () => {
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    await choosePhoto();
    typeInto(fixture, 'input[type=number]', '82.4');
    typeInto(fixture, 'textarea', ' Day one ');
    await submitForm(fixture);
    expect(saver.save).toHaveBeenCalledWith({
      takenOn: today(),
      weightKg: 82.4,
      note: 'Day one',
      photo,
    });
    expect(saved).toHaveBeenCalled();
  });

  it('takes the photo when the timer ends and can be stopped before', async () => {
    await click('Sacar una foto');
    const video = element().querySelector('video')!;
    Object.defineProperty(video, 'videoWidth', { value: 600 });
    typeInto(fixture, '[data-testid=timer]', '5');
    await fixture.whenStable();
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    try {
      await click('Capturar');
      expect(element().querySelector('.countdown')!.textContent).toBe('5');
      vi.advanceTimersByTime(2000);
      await fixture.whenStable();
      expect(element().querySelector('.countdown')!.textContent).toBe('3');
      await click('Detener');
      vi.advanceTimersByTime(10_000);
      await fixture.whenStable();
      expect(captureFrame).not.toHaveBeenCalled();
      expect(element().querySelector('.countdown')).toBeNull();

      await click('Capturar');
      vi.advanceTimersByTime(5000);
      await vi.waitFor(() => expect(captureFrame).toHaveBeenCalledTimes(1));
      await fixture.whenStable();
      expect(element().querySelector('.preview')).not.toBeNull();
      expect(track.stop).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the previous photo semi-transparent over the camera only when asked', async () => {
    await click('Sacar una foto');
    expect(element().querySelector('.stage img')).toBeNull();
    await click('Mostrar la foto anterior');
    const overlay = element().querySelector<HTMLImageElement>('.stage img')!;
    expect(overlay.src).toBe('https://photos.test/previous.jpg');
    expect(Number(overlay.style.opacity)).toBeGreaterThan(0);
    expect(Number(overlay.style.opacity)).toBeLessThan(1);
  });

  it('turns the camera off when the form closes', async () => {
    await click('Sacar una foto');
    fixture.destroy();
    expect(track.stop).toHaveBeenCalled();
  });

  it('offers the photo picker when the camera is blocked', async () => {
    vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValue(new Error('denied'));
    await click('Sacar una foto');
    expect(element().textContent).toContain('No se pudo iniciar la captura');
    expect(element().querySelector('input[type=file]')).not.toBeNull();
  });
});
