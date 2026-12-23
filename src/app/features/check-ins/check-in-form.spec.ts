import { ComponentFixture, TestBed } from '@angular/core/testing';
import { submitForm, typeInto } from '../../../mocks/form-helpers.mock';
import { PhotoProcessor } from '../../data/photo-processor';
import { CheckInSaver } from '../../domain/check-in-saver';
import { today } from '../../domain/local-date';
import { CheckInForm } from './check-in-form';

describe('CheckInForm', () => {
  const photo = new Blob(['photo'], { type: 'image/jpeg' });
  const track = { stop: vi.fn() };
  let saver: { save: ReturnType<typeof vi.fn> };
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
    saver = { save: vi.fn().mockResolvedValue(undefined) };
    TestBed.configureTestingModule({
      providers: [
        { provide: CheckInSaver, useValue: saver },
        { provide: PhotoProcessor, useValue: { toJpeg: vi.fn().mockResolvedValue(photo) } },
      ],
    });
    fixture = TestBed.createComponent(CheckInForm);
    fixture.componentRef.setInput('previousPhotoUrl', 'https://photos.test/previous.jpg');
    await fixture.whenStable();
  });

  it('asks for a photo before saving', async () => {
    typeInto(fixture, 'input[type=number]', '82.4');
    await submitForm(fixture);
    expect(saver.save).not.toHaveBeenCalled();
    expect(element().textContent).toContain('Falta la foto');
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

  it('shows the previous photo semi-transparent over the camera', async () => {
    await click('Sacar una foto');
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
