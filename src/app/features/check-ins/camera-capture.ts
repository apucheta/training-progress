import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { PhotoProcessor } from '../../data/photo-processor';
import { errorMessage } from '../../shared/error-message';

const TIMER_SECONDS = [0, 5, 10];

@Component({
  selector: 'app-camera-capture',
  template: `
    @if (stream(); as stream) {
      <div class="stage">
        <video #video autoplay playsinline muted [muted]="true" [srcObject]="stream"></video>
        @if (isGuideVisible()) {
          <img [src]="previousPhotoUrl()" alt="" [style.opacity]="overlay() / 100" />
        }
        @if (countdown(); as seconds) {
          <div class="countdown" role="timer">{{ seconds }}</div>
        }
      </div>
      <label
        >Temporizador
        <select data-testid="timer" (change)="delay.set(+$any($event.target).value)">
          @for (seconds of timerSeconds; track seconds) {
            <option [value]="seconds" [selected]="seconds === delay()">
              {{ seconds === 0 ? 'Sin temporizador' : seconds + ' segundos' }}
            </option>
          }
        </select>
      </label>
      @if (previousPhotoUrl()) {
        <button type="button" class="quiet" (click)="isGuideVisible.set(!isGuideVisible())">
          {{ isGuideVisible() ? 'Ocultar' : 'Mostrar' }} la foto anterior
        </button>
      }
      @if (isGuideVisible()) {
        <label
          >Intensidad de la foto anterior
          <input
            type="range"
            min="0"
            max="80"
            [value]="overlay()"
            (input)="overlay.set(+$any($event.target).value)"
          />
        </label>
      }
      <div class="actions">
        @if (countdown()) {
          <button type="button" (click)="stopCountdown()">Detener</button>
        } @else {
          <button #shutter type="button" (click)="shoot(video)">Capturar</button>
        }
        <button type="button" class="secondary" (click)="switchCamera()">Cambiar de lente</button>
        <button type="button" class="quiet" (click)="stop()">Cancelar</button>
      </div>
    } @else {
      <div class="actions">
        <button #opener type="button" class="secondary" (click)="start()">Sacar una foto</button>
        <label class="file"
          >Elegir una foto
          <input type="file" accept="image/*" (change)="choose($event)" />
        </label>
      </div>
    }
    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
  `,
  styles: `
    .stage {
      position: relative;
      background: #000;
      border-radius: 12px;
      overflow: hidden;
    }
    .countdown {
      position: absolute;
      inset: 0;
      display: grid;
      place-content: center;
      color: #fff;
      font-size: 6rem;
      font-weight: 700;
      line-height: 1;
      text-shadow: 0 2px 12px rgb(0 0 0 / 0.7);
      pointer-events: none;
    }
    label:not(.file) {
      margin-top: 12px;
    }
    video {
      display: block;
      width: 100%;
      max-height: 70vh;
      object-fit: contain;
    }
    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      pointer-events: none;
    }
  `,
})
export class CameraCapture {
  readonly previousPhotoUrl = input('');
  readonly photo = output<Blob>();

  private readonly processor = inject(PhotoProcessor);
  private facingMode: 'user' | 'environment' = 'environment';
  private isDestroyed = false;
  protected readonly stream = signal<MediaStream | null>(null);
  protected readonly overlay = signal(35);
  protected readonly isGuideVisible = signal(false);
  protected readonly timerSeconds = TIMER_SECONDS;
  protected readonly delay = signal(0);
  protected readonly countdown = signal(0);
  private timer?: ReturnType<typeof setInterval>;
  private readonly opener = viewChild<ElementRef<HTMLElement>>('opener');
  private readonly shutter = viewChild<ElementRef<HTMLElement>>('shutter');
  protected readonly error = signal('');

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.isDestroyed = true;
      this.stop();
    });
  }

  focus(): void {
    (this.opener() ?? this.shutter())?.nativeElement.focus();
  }

  protected async start(): Promise<void> {
    this.error.set('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: this.facingMode, width: { ideal: 1600 } },
      });
      if (this.isDestroyed) stream.getTracks().forEach((track) => track.stop());
      else this.stream.set(stream);
    } catch {
      this.error.set(
        'No se pudo iniciar la captura. Revisar los permisos o elegir una foto guardada.',
      );
    }
  }

  protected stop(): void {
    this.stopCountdown();
    this.stream()
      ?.getTracks()
      .forEach((track) => track.stop());
    this.stream.set(null);
  }

  protected async switchCamera(): Promise<void> {
    this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
    this.stop();
    await this.start();
  }

  protected shoot(video: HTMLVideoElement): void {
    if (this.delay() === 0) {
      void this.capture(video);
      return;
    }
    this.countdown.set(this.delay());
    this.timer = setInterval(() => {
      this.countdown.update((seconds) => seconds - 1);
      if (this.countdown() > 0) return;
      this.stopCountdown();
      void this.capture(video);
    }, 1000);
  }

  protected stopCountdown(): void {
    clearInterval(this.timer);
    this.countdown.set(0);
  }

  private async capture(video: HTMLVideoElement): Promise<void> {
    if (!video.videoWidth) return;
    await this.emitPhoto(() => this.processor.captureFrame(video));
    this.stop();
  }

  protected async choose(event: Event): Promise<void> {
    const picker = event.target as HTMLInputElement;
    const file = picker.files?.[0];
    if (file) await this.emitPhoto(() => this.processor.toJpeg(file));
    picker.value = '';
  }

  private async emitPhoto(read: () => Promise<Blob>): Promise<void> {
    this.error.set('');
    try {
      const photo = await read();
      if (!this.isDestroyed) this.photo.emit(photo);
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
  }
}
