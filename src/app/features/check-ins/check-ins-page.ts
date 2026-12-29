import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatWeight } from '../../domain/format-weight';
import { formatLocalDate } from '../../domain/local-date';
import { GoalTracker } from '../../domain/goal-tracker';
import { CheckIn } from '../../domain/models';
import { PHOTO_REFRESH_MS, ProgressTimeline } from '../../domain/progress-timeline';
import { CheckInRepository } from '../../domain/repositories';
import { GoalStatus } from '../../domain/weight-goal';
import { errorMessage } from '../../shared/error-message';
import { GoalMessage } from '../../shared/goal-message';
import { focusAfterRender } from '../../shared/focus';
import { listResource } from '../../shared/list-resource';
import { LoadError } from '../../shared/load-error';
import { CheckInForm, SavedCheckIn } from './check-in-form';
import { CheckInPhoto } from './check-in-photo';

@Component({
  selector: 'app-check-ins-page',
  imports: [CheckInForm, CheckInPhoto, GoalMessage, LoadError, RouterLink],
  template: `
    <div class="title">
      <h1>Fotos</h1>
      @if (!openForm()) {
        <div class="actions">
          @if (checkIns().length >= 2) {
            <button type="button" class="secondary" routerLink="/check-ins/compare">
              Comparar
            </button>
          }
          <button type="button" data-new (click)="open('new')">Nueva foto</button>
        </div>
      }
    </div>
    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
    @if (loadError(); as message) {
      <app-load-error [message]="message" (retry)="timeline.refresh()" />
    }
    <p class="saved" role="status">{{ savedMessage() }}</p>
    <div role="status">
      @if (goalStatus(); as status) {
        <app-goal-message class="card" [status]="status" />
      }
    </div>
    @if (openForm(); as target) {
      <app-check-in-form
        [checkIn]="target === 'new' ? null : target"
        [previousPhotoUrl]="checkIns()[0]?.photoUrl ?? ''"
        (saved)="onSaved($event)"
        (cancelled)="close()"
      />
    }
    @if (checkIns().length > 0) {
      <ul class="photos">
        @for (checkIn of checkIns(); track checkIn.id) {
          <li class="card">
            <app-check-in-photo [url]="checkIn.photoUrl" [date]="formatDate(checkIn.takenOn)" />
            <div class="details">
              <strong>{{ formatDate(checkIn.takenOn) }}</strong>
              @if (checkIn.weightKg !== null) {
                <span>{{ formatWeight(checkIn.weightKg) }} kg</span>
              }
              @if (checkIn.note) {
                <p>{{ checkIn.note }}</p>
              }
              <div class="actions">
                <button
                  type="button"
                  class="quiet"
                  [attr.data-edit]="checkIn.id"
                  [attr.aria-label]="'Editar la foto del ' + formatDate(checkIn.takenOn)"
                  [disabled]="isBusy()"
                  (click)="open(checkIn)"
                >
                  Editar
                </button>
                <button
                  type="button"
                  class="quiet"
                  [attr.aria-label]="'Borrar la foto del ' + formatDate(checkIn.takenOn)"
                  [disabled]="isBusy()"
                  (click)="remove(checkIn)"
                >
                  {{ removingId() === checkIn.id ? 'Borrando…' : 'Borrar' }}
                </button>
              </div>
            </div>
          </li>
        }
      </ul>
    } @else if (timeline.isLoading()) {
      <p class="muted">Cargando…</p>
    } @else if (!loadError() && !openForm()) {
      <section class="card tips">
        <p>La primera foto es el punto de partida. Para que las siguientes se puedan comparar:</p>
        <ul>
          <li>El mismo lugar, con luz de frente.</li>
          <li>El telefono apoyado a la altura del pecho, a unos dos metros.</li>
          <li>La misma pose y ropa parecida.</li>
          <li>Una foto por mes alcanza.</li>
        </ul>
      </section>
    }
  `,
  styles: `
    .title {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .title .actions {
      margin-top: 0;
    }
    ul.photos {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 16px;
      padding: 0;
      list-style: none;
    }
    li.card {
      padding: 0;
      margin: 0;
      overflow: hidden;
    }
    .details {
      display: grid;
      gap: 4px;
      padding: 12px 16px;
      justify-items: start;
    }
    .details .actions {
      gap: 16px;
      margin-top: 0;
    }
    .tips ul {
      margin: 8px 0 0;
      padding-left: 20px;
    }
    .saved:not(:empty) {
      margin-block: 0 16px;
    }
    app-goal-message {
      display: block;
    }
    p {
      margin: 0;
      overflow-wrap: anywhere;
    }
  `,
})
export class CheckInsPage {
  private readonly progress = inject(ProgressTimeline);
  private readonly repository = inject(CheckInRepository);
  protected readonly timeline = listResource(() => this.progress.list(), {
    refreshAfterMs: PHOTO_REFRESH_MS,
  });
  protected readonly checkIns = this.timeline.items;
  protected readonly loadError = this.timeline.error;
  private readonly goalTracker = inject(GoalTracker);
  protected readonly goalStatus = signal<GoalStatus | null>(null);
  protected readonly openForm = signal<CheckIn | 'new' | null>(null);
  protected readonly removingId = signal('');
  protected readonly isBusy = computed(() => this.openForm() !== null || this.removingId() !== '');
  protected readonly savedMessage = signal('');
  private readonly focus = focusAfterRender();
  protected readonly error = signal('');
  protected readonly formatDate = formatLocalDate;
  protected readonly formatWeight = formatWeight;

  protected open(target: CheckIn | 'new'): void {
    this.goalStatus.set(null);
    this.savedMessage.set('');
    this.openForm.set(target);
  }

  protected close(): void {
    const target = this.openForm();
    this.openForm.set(null);
    this.focus(target === null || target === 'new' ? '[data-new]' : `[data-edit="${target.id}"]`);
  }

  protected async onSaved({ takenOn, hasWeight }: SavedCheckIn): Promise<void> {
    this.savedMessage.set(`Foto guardada: ${formatLocalDate(takenOn)}.`);
    this.openForm.set(null);
    this.focus('[data-new]');
    this.timeline.refresh();
    if (hasWeight) this.goalStatus.set(await this.goalTracker.status().catch(() => null));
  }

  protected async remove(checkIn: CheckIn): Promise<void> {
    if (
      !confirm(
        `¿Borrar la foto y la nota del ${formatLocalDate(checkIn.takenOn)}? No se puede deshacer.`,
      )
    )
      return;
    this.error.set('');
    this.savedMessage.set('');
    this.removingId.set(checkIn.id);
    try {
      await this.repository.remove(checkIn);
      this.timeline.refresh();
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
    this.removingId.set('');
  }
}
