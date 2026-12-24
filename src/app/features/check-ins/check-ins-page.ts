import { Component, inject, signal } from '@angular/core';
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
import { listResource } from '../../shared/list-resource';
import { CheckInForm } from './check-in-form';

@Component({
  selector: 'app-check-ins-page',
  imports: [CheckInForm, GoalMessage, RouterLink],
  template: `
    <div class="title">
      <h1>Fotos</h1>
      @if (!isAdding()) {
        <div class="actions">
          @if (checkIns().length >= 2) {
            <button type="button" class="secondary" routerLink="/check-ins/compare">
              Comparar
            </button>
          }
          <button type="button" (click)="startAdding()">Nueva foto</button>
        </div>
      }
    </div>
    @if (error() || loadError(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
    @if (goalStatus(); as status) {
      <app-goal-message class="card" [status]="status" />
    }
    @if (isAdding()) {
      <app-check-in-form
        [previousPhotoUrl]="checkIns()[0]?.photoUrl ?? ''"
        (saved)="onSaved()"
        (cancelled)="isAdding.set(false)"
      />
    }
    @if (checkIns().length > 0) {
      <ul>
        @for (checkIn of checkIns(); track checkIn.id) {
          <li class="card">
            <img
              [src]="checkIn.photoUrl"
              [alt]="'Foto de progreso del ' + formatDate(checkIn.takenOn)"
              loading="lazy"
            />
            <div class="details">
              <strong>{{ formatDate(checkIn.takenOn) }}</strong>
              @if (checkIn.weightKg !== null) {
                <span>{{ formatWeight(checkIn.weightKg) }} kg</span>
              }
              @if (checkIn.note) {
                <p>{{ checkIn.note }}</p>
              }
              <button
                type="button"
                class="quiet"
                [attr.aria-label]="'Borrar la foto del ' + formatDate(checkIn.takenOn)"
                (click)="remove(checkIn)"
              >
                Borrar
              </button>
            </div>
          </li>
        }
      </ul>
    } @else if (timeline.isLoading()) {
      <p class="muted">Cargando…</p>
    } @else if (!loadError() && !isAdding()) {
      <p class="muted">La primera foto sirve de referencia para la pose de las siguientes.</p>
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
    ul {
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
    img {
      display: block;
      width: 100%;
      aspect-ratio: 3 / 4;
      object-fit: cover;
      background: var(--line);
    }
    .details {
      display: grid;
      gap: 4px;
      padding: 12px 16px;
      justify-items: start;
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
  protected readonly isAdding = signal(false);
  protected readonly error = signal('');
  protected readonly formatDate = formatLocalDate;
  protected readonly formatWeight = formatWeight;

  protected startAdding(): void {
    this.goalStatus.set(null);
    this.isAdding.set(true);
  }

  protected async onSaved(): Promise<void> {
    this.isAdding.set(false);
    this.timeline.refresh();
    this.goalStatus.set(await this.goalTracker.status().catch(() => null));
  }

  protected async remove(checkIn: CheckIn): Promise<void> {
    if (
      !confirm(
        `¿Borrar la foto y la nota del ${formatLocalDate(checkIn.takenOn)}? No se puede deshacer.`,
      )
    )
      return;
    this.error.set('');
    try {
      await this.repository.remove(checkIn);
      this.timeline.refresh();
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
  }
}
