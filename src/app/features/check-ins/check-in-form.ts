import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength } from '@angular/forms/signals';
import { CheckInSaver } from '../../domain/check-in-saver';
import { today } from '../../domain/local-date';
import { NOTE_MAX_LENGTH } from '../../domain/models';
import { pastOrToday } from '../../shared/date-rules';
import { errorMessage } from '../../shared/error-message';
import { FieldError } from '../../shared/field-error';
import { followToday } from '../../shared/follow-today';
import { validWeight } from '../../shared/weight-rules';
import { CameraCapture } from './camera-capture';

@Component({
  selector: 'app-check-in-form',
  imports: [CameraCapture, FieldError, FormField, FormRoot],
  template: `
    <form class="card" [formRoot]="checkInForm">
      @if (previewUrl(); as url) {
        <img class="preview" [src]="url" alt="Foto nueva" />
        <button type="button" class="quiet" (click)="setPhoto(null)">Usar otra foto</button>
      } @else {
        <app-camera-capture [previousPhotoUrl]="previousPhotoUrl()" (photo)="setPhoto($event)" />
      }
      <label>Fecha <input type="date" [formField]="checkInForm.takenOn" /></label>
      <app-field-error [field]="checkInForm.takenOn" />
      <label
        >Peso (kg)
        <input type="number" step="0.1" inputmode="decimal" [formField]="checkInForm.weightKg"
      /></label>
      <app-field-error [field]="checkInForm.weightKg" />
      <label>Nota <textarea rows="2" [formField]="checkInForm.note"></textarea></label>
      <app-field-error [field]="checkInForm.note" />
      @if (error(); as message) {
        <p class="error" role="alert">{{ message }}</p>
      }
      <div class="actions">
        <button type="submit" [disabled]="checkInForm().submitting()">Guardar foto</button>
        <button
          type="button"
          class="quiet"
          [disabled]="checkInForm().submitting()"
          (click)="cancelled.emit()"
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
  readonly saved = output<void>();
  readonly cancelled = output<void>();

  private readonly saver = inject(CheckInSaver);
  private photo: Blob | null = null;
  protected readonly previewUrl = signal('');
  protected readonly error = signal('');

  protected readonly checkInForm = form(
    signal({ takenOn: today(), weightKg: null as number | null, note: '' }),
    (path) => {
      pastOrToday(path.takenOn);
      validWeight(path.weightKg);
      maxLength(path.note, NOTE_MAX_LENGTH, {
        message: `No puede superar los ${NOTE_MAX_LENGTH} caracteres`,
      });
    },
    { submission: { action: () => this.save() } },
  );

  constructor() {
    followToday(this.checkInForm.takenOn);
    inject(DestroyRef).onDestroy(() => this.setPhoto(null));
  }

  protected setPhoto(photo: Blob | null): void {
    if (this.previewUrl()) URL.revokeObjectURL(this.previewUrl());
    this.photo = photo;
    this.previewUrl.set(photo ? URL.createObjectURL(photo) : '');
  }

  private async save(): Promise<void> {
    if (!this.photo) {
      this.error.set('Falta la foto');
      return;
    }
    this.error.set('');
    const { takenOn, weightKg, note } = this.checkInForm().value();
    try {
      await this.saver.save({ takenOn, weightKg: weightKg!, note: note.trim(), photo: this.photo });
      this.saved.emit();
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
  }
}
