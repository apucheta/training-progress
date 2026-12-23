import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { PhotoProcessor } from '../../data/photo-processor';
import { errorMessage } from '../../shared/error-message';

@Component({
  selector: 'app-camera-capture',
  template: `
    @if (stream(); as stream) {
      <div class="stage">
        <video #video autoplay playsinline muted [muted]="true" [srcObject]="stream"></video>
        @if (previousPhotoUrl(); as url) {
          <img [src]="url" alt="" [style.opacity]="overlay() / 100" />
        }
      </div>
      @if (previousPhotoUrl()) {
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
        <button type="button" (click)="capture(video)">Capturar</button>
        <button type="button" class="secondary" (click)="switchCamera()">Cambiar de lente</button>
        <button type="button" class="quiet" (click)="stop()">Cancelar</button>
      </div>
    } @else {
      <div class="actions">
        <button type="button" class="secondary" (click)="start()">Sacar una foto</button>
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
  protected readonly error = signal('');

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.isDestroyed = true;
      this.stop();
    });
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

  protected async capture(video: HTMLVideoElement): Promise<void> {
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
