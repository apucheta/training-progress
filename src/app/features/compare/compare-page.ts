import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { formatWeight, formatWeightChange } from '../../domain/format-weight';
import { formatLocalDate } from '../../domain/local-date';
import {
  PHOTO_REFRESH_MS,
  ProgressTimeline,
  TimelineCheckIn,
} from '../../domain/progress-timeline';
import { listResource } from '../../shared/list-resource';

@Component({
  selector: 'app-compare-page',
  template: `
    <h1>Antes y ahora</h1>
    @if (checkIns().length === 0 && loadError(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    } @else if (checkIns().length === 0 && timeline.isLoading()) {
      <p class="muted">Cargando…</p>
    } @else if (checkIns().length < 2) {
      <p class="muted">Para comparar hacen falta al menos dos fotos.</p>
    } @else {
      <section class="card">
        <div class="inline">
          <label
            >Antes
            <select (change)="beforeId.set($any($event.target).value)">
              @for (checkIn of checkIns(); track checkIn.id) {
                <option [value]="checkIn.id" [selected]="checkIn.id === beforeId()">
                  {{ describe(checkIn) }}
                </option>
              }
            </select>
          </label>
          <label
            >Ahora
            <select (change)="afterId.set($any($event.target).value)">
              @for (checkIn of checkIns(); track checkIn.id) {
                <option [value]="checkIn.id" [selected]="checkIn.id === afterId()">
                  {{ describe(checkIn) }}
                </option>
              }
            </select>
          </label>
        </div>
        @if (before(); as before) {
          @if (after(); as after) {
            <div class="stage">
              <img [src]="after.photoUrl" [alt]="'Ahora, ' + formatDate(after.takenOn)" />
              <img
                class="before"
                [src]="before.photoUrl"
                [alt]="'Antes, ' + formatDate(before.takenOn)"
                [style.clip-path]="'inset(0 ' + (100 - position()) + '% 0 0)'"
              />
              <div class="divider" [style.left.%]="position()"></div>
              <input
                type="range"
                min="0"
                max="100"
                aria-label="Mostrar la foto de antes"
                [value]="position()"
                (input)="position.set(+$any($event.target).value)"
              />
            </div>
            @if (weightChange(); as change) {
              <p class="muted">{{ change }}</p>
            }
          }
        }
      </section>
    }
  `,
  styles: `
    .stage {
      position: relative;
      margin-top: 16px;
      aspect-ratio: 3 / 4;
      max-height: 75vh;
      margin-inline: auto;
      overflow: hidden;
      border-radius: 12px;
      background: #000;
    }
    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .before {
      background: #000;
    }
    .divider {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 3px;
      margin-left: -1.5px;
      background: #fff;
      pointer-events: none;
    }
    input {
      position: absolute;
      inset: auto 0 12px;
      width: 100%;
      margin: 0;
      padding: 0;
    }
  `,
})
export class ComparePage {
  private readonly progress = inject(ProgressTimeline);
  protected readonly timeline = listResource(() => this.progress.list(), {
    refreshAfterMs: PHOTO_REFRESH_MS,
  });
  protected readonly checkIns = this.timeline.items;
  protected readonly loadError = this.timeline.error;
  protected readonly beforeId = this.selection((checkIns) => checkIns.at(-1));
  protected readonly afterId = this.selection((checkIns) => checkIns[0]);
  protected readonly before = computed(() =>
    this.checkIns().find(({ id }) => id === this.beforeId()),
  );
  protected readonly after = computed(() =>
    this.checkIns().find(({ id }) => id === this.afterId()),
  );
  protected readonly position = signal(50);
  protected readonly formatDate = formatLocalDate;

  protected readonly weightChange = computed(() => {
    const before = this.before()?.weightKg ?? null;
    const after = this.after()?.weightKg ?? null;
    if (before === null || after === null) return '';
    return `${formatWeight(before)} kg → ${formatWeight(after)} kg (${formatWeightChange(after - before)} kg)`;
  });

  private selection(byDefault: (checkIns: TimelineCheckIn[]) => TimelineCheckIn | undefined) {
    return linkedSignal<TimelineCheckIn[], string | undefined>({
      source: this.checkIns,
      computation: (checkIns, previous) =>
        checkIns.find(({ id }) => id === previous?.value)?.id ?? byDefault(checkIns)?.id,
    });
  }

  protected describe(checkIn: TimelineCheckIn): string {
    const date = formatLocalDate(checkIn.takenOn);
    return checkIn.weightKg === null ? date : `${date} · ${formatWeight(checkIn.weightKg)} kg`;
  }
}
