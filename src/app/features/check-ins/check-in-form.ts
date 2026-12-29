import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, FormRoot, maxLength } from '@angular/forms/signals';
import { CheckInSaver } from '../../domain/check-in-saver';
import { formatWeight } from '../../domain/format-weight';
import { today } from '../../domain/local-date';
import { CheckIn, NOTE_MAX_LENGTH } from '../../domain/models';
import { WeightRepository } from '../../domain/repositories';
import { pastOrToday } from '../../shared/date-rules';
import { errorMessage } from '../../shared/error-message';
import { FieldError } from '../../shared/field-error';
import { focusFirstError, focusOnOpen } from '../../shared/focus';
import { followToday } from '../../shared/follow-today';
import { listResource } from '../../shared/list-resource';
import { REPLACE_UNKNOWN, weightLimits } from '../../shared/weight-rules';
import { CameraCapture } from './camera-capture';

export interface SavedCheckIn {
  takenOn: string;
  hasWeight: boolean;
}

@Component({
  selector: 'app-check-in-form',
  imports: [CameraCapture, FieldError, FormField, FormRoot],
  template: `
    <form
      class="card"
      aria-labelledby="check-in-title"
      [attr.aria-busy]="checkInForm().submitting()"
      [formRoot]="checkInForm"
    >
      <h2 #title id="check-in-title" tabindex="-1">
        {{ checkIn() ? 'Editar foto' : 'Nueva foto' }}
      </h2>
      @if (previewUrl(); as url) {
        <img class="preview" [src]="url" alt="Foto nueva" />
        <button
          type="button"
          class="quiet"
          [disabled]="checkInForm().submitting()"
          (click)="setPhoto(null)"
        >
          Usar otra foto
        </button>
      } @else if (!checkIn()) {
        <app-camera-capture [previousPhotoUrl]="previousPhotoUrl()" (photo)="setPhoto($event)" />
        @if (isPhotoMissing()) {
          <small class="error" role="alert">Falta la foto</small>
        }
      }
      <label>Fecha <input type="date" [formField]="checkInForm.takenOn" /></label>
      <app-field-error [field]="checkInForm.takenOn" />
      <div>
        <label
          >Peso (kg), opcional
          <input type="number" step="0.1" inputmode="decimal" [formField]="checkInForm.weightKg"
        /></label>
        <p class="muted" role="status">{{ storedWeightHint() }}</p>
      </div>
      <app-field-error [field]="checkInForm.weightKg" />
      <label>Nota <textarea rows="2" [formField]="checkInForm.note"></textarea></label>
      <app-field-error [field]="checkInForm.note" />
      @if (error(); as message) {
        <p class="error" role="alert">{{ message }}</p>
      }
      <div class="actions">
        <button type="submit" [disabled]="checkInForm().submitting()">{{ submitLabel() }}</button>
        <button
          type="button"
          class="quiet"
          [disabled]="checkInForm().submitting()"
          (click)="cancel()"
        >
          Cancelar
        </button>
      </div>
    </form>
  `,
  styles: `
    .preview {
      display: block;
      max-width: 100%;
      max-height: 50vh;
      margin-inline: auto;
      border-radius: 12px;
    }
  `,
})
export class CheckInForm {
  readonly previousPhotoUrl = input('');
  readonly checkIn = input<CheckIn | null>(null);
  readonly saved = output<SavedCheckIn>();
  readonly cancelled = output<void>();

  private readonly saver = inject(CheckInSaver);
  private readonly weightRepository = inject(WeightRepository);
  private readonly weights = listResource(() => this.weightRepository.list());
  private readonly photo = signal<Blob | null>(null);
  private readonly wasRejected = signal(false);
  protected readonly isPhotoMissing = computed(
    () => this.wasRejected() && !this.checkIn() && !this.photo(),
  );
  protected readonly previewUrl = signal('');
  protected readonly error = signal('');

  protected readonly checkInForm = form(
    linkedSignal(() => ({
      takenOn: this.checkIn()?.takenOn ?? today(),
      weightKg: null as number | null,
      note: this.checkIn()?.note ?? '',
    })),
    (path) => {
      pastOrToday(path.takenOn);
      weightLimits(path.weightKg);
      maxLength(path.note, NOTE_MAX_LENGTH, {
        message: `No puede superar los ${NOTE_MAX_LENGTH} caracteres`,
      });
    },
    { submission: { action: () => this.save(), onInvalid: () => this.showErrors() } },
  );
  protected readonly submitLabel = computed(() => {
    if (this.checkInForm().submitting()) return 'Guardando…';
    return this.checkIn() ? 'Guardar cambios' : 'Guardar foto';
  });
  protected readonly storedWeightHint = computed(() => {
    const date = this.checkInForm.takenOn().value();
    const stored = this.weights.items().find(({ measuredOn }) => measuredOn === date);
    const hasTyped = this.checkInForm.weightKg().value() !== null;
    if (!stored) {
      const isUnknown = this.weights.isLoading() || this.weights.error() !== '';
      return isUnknown && hasTyped ? REPLACE_UNKNOWN : '';
    }
    const consequence = hasTyped ? 'Al guardar se reemplaza.' : 'No hace falta cargarlo.';
    return `Ese dia ya tiene ${formatWeight(stored.weightKg)} kg. ${consequence}`;
  });

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');
  private readonly camera = viewChild(CameraCapture);

  constructor() {
    focusOnOpen(this.title);
    followToday(this.checkInForm.takenOn, () => !this.checkIn());
    inject(DestroyRef).onDestroy(() => this.setPhoto(null));
  }

  protected setPhoto(photo: Blob | null): void {
    if (this.previewUrl()) URL.revokeObjectURL(this.previewUrl());
    this.photo.set(photo);
    this.previewUrl.set(photo ? URL.createObjectURL(photo) : '');
  }

  protected cancel(): void {
    if (this.photo() && !confirm('¿Descartar la foto nueva? Todavia no se guardo.')) return;
    this.cancelled.emit();
  }

  private showErrors(): void {
    this.wasRejected.set(true);
    if (this.isPhotoMissing()) this.camera()?.focus();
    else focusFirstError(this.checkInForm);
  }

  private async save(): Promise<void> {
    const checkIn = this.checkIn();
    const photo = this.photo();
    if (!checkIn && !photo) {
      this.showErrors();
      return;
    }
    this.error.set('');
    const { takenOn, weightKg, note } = this.checkInForm().value();
    const details = { takenOn, weightKg, note: note.trim() };
    try {
      if (checkIn) await this.saver.update(checkIn.id, details);
      else await this.saver.save({ ...details, photo: photo! });
      this.saved.emit({ takenOn, hasWeight: weightKg !== null });
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
  }
}
