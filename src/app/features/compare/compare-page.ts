import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatWeight, formatWeightChange } from '../../domain/format-weight';
import { formatLocalDate } from '../../domain/local-date';
import {
  PHOTO_REFRESH_MS,
  ProgressTimeline,
  TimelineCheckIn,
} from '../../domain/progress-timeline';
import { EyeToggle } from '../../shared/eye-toggle';
import { listResource } from '../../shared/list-resource';
import { LoadError } from '../../shared/load-error';

const LABEL_MARGIN = 20;

@Component({
  selector: 'app-compare-page',
  imports: [EyeToggle, LoadError, RouterLink],
  template: `
    <div class="title">
      <h1>Antes y ahora</h1>
      <button type="button" class="quiet" routerLink="/check-ins">Volver a Fotos</button>
    </div>
    @if (checkIns().length === 0 && loadError(); as message) {
      <app-load-error [message]="message" (retry)="timeline.refresh()" />
    } @else if (checkIns().length === 0 && timeline.isLoading()) {
      <p class="muted">Cargando…</p>
    } @else if (checkIns().length < 2) {
      <p class="muted">Para comparar hacen falta al menos dos fotos.</p>
    } @else {
      <section class="card">
        <div class="dates">
          <label
            >Antes
            <select (change)="beforeId.set($any($event.target).value)">
              @for (checkIn of checkIns(); track checkIn.id) {
                <option [value]="checkIn.id" [selected]="checkIn.id === beforeId()">
                  {{ formatDate(checkIn.takenOn) }}
                </option>
              }
            </select>
          </label>
          <label
            >Ahora
            <select (change)="afterId.set($any($event.target).value)">
              @for (checkIn of checkIns(); track checkIn.id) {
                <option [value]="checkIn.id" [selected]="checkIn.id === afterId()">
                  {{ formatDate(checkIn.takenOn) }}
                </option>
              }
            </select>
          </label>
        </div>
        @if (before(); as before) {
          @if (after(); as after) {
            <div class="modes" role="group" aria-label="Modo de comparar">
              <button
                type="button"
                class="secondary"
                [attr.aria-pressed]="!isVertical()"
                (click)="isVertical.set(false)"
              >
                Horizontal
              </button>
              <button
                type="button"
                class="secondary"
                [attr.aria-pressed]="isVertical()"
                (click)="isVertical.set(true)"
              >
                Vertical
              </button>
            </div>
            <div class="stage" [class.vertical]="isVertical()" [style.--position.%]="position()">
              @if (isVisible()) {
                <img [src]="after.photoUrl" [alt]="'Ahora, ' + formatDate(after.takenOn)" />
                <img
                  class="before"
                  [src]="before.photoUrl"
                  [alt]="'Antes, ' + formatDate(before.takenOn)"
                  [style.clip-path]="clipPath()"
                />
                <div class="divider"></div>
                @if (position() > labelMargin) {
                  <span class="tag before-tag" aria-hidden="true">Antes</span>
                }
                @if (position() < 100 - labelMargin) {
                  <span class="tag after-tag" aria-hidden="true">Ahora</span>
                }
                <input
                  type="range"
                  min="0"
                  max="100"
                  aria-label="Mostrar la foto de antes"
                  [value]="position()"
                  (input)="position.set(+$any($event.target).value)"
                />
              }
              <app-eye-toggle label="las fotos" [(isVisible)]="isVisible" />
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
    .title {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 8px;
    }
    h1 {
      margin: 0;
    }
    .dates {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .stage {
      position: relative;
      width: min(100%, max(200px, (100dvh - 400px) * 3 / 4));
      margin-top: 12px;
      aspect-ratio: 3 / 4;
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
    .tag {
      position: absolute;
      top: 60px;
      padding: 4px 10px;
      color: #fff;
      background: rgb(0 0 0 / 0.55);
      border-radius: 8px;
      font-size: 0.875rem;
      pointer-events: none;
    }
    .before-tag {
      left: 12px;
    }
    .after-tag {
      right: 12px;
    }
    .vertical .after-tag {
      inset: auto auto 12px 12px;
    }
    .divider {
      position: absolute;
      inset: 0 auto 0 var(--position);
      width: 3px;
      margin-left: -1.5px;
      background: #fff;
      pointer-events: none;
    }
    .vertical .divider {
      inset: var(--position) 0 auto;
      width: auto;
      height: 3px;
      margin: -1.5px 0 0;
    }
    input {
      position: absolute;
      inset: auto 0 12px;
      width: 100%;
      margin: 0;
      padding: 0;
    }
    .vertical input {
      inset: 0 4px 0 auto;
      width: 44px;
      height: 100%;
      writing-mode: vertical-lr;
    }
    .modes {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-top: 12px;
    }
    .modes [aria-pressed='true'] {
      border-color: var(--accent);
      box-shadow: inset 0 0 0 1px var(--accent);
    }
    .modes [aria-pressed='false'] {
      color: var(--text-muted);
      font-weight: 400;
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
  protected readonly labelMargin = LABEL_MARGIN;
  protected readonly isVertical = signal(false);
  protected readonly isVisible = signal(false);
  protected readonly clipPath = computed(() => {
    const hidden = `${100 - this.position()}%`;
    return this.isVertical() ? `inset(0 0 ${hidden} 0)` : `inset(0 ${hidden} 0 0)`;
  });
  protected readonly formatDate = formatLocalDate;

  protected readonly weightChange = computed(() => {
    const before = this.before()?.weightKg ?? null;
    const after = this.after()?.weightKg ?? null;
    if (before === null && after === null) return '';
    if (before === null) return `Ahora: ${formatWeight(after!)} kg`;
    if (after === null) return `Antes: ${formatWeight(before)} kg`;
    return `${formatWeight(before)} kg → ${formatWeight(after)} kg (${formatWeightChange(after - before)} kg)`;
  });

  private selection(byDefault: (checkIns: TimelineCheckIn[]) => TimelineCheckIn | undefined) {
    return linkedSignal<TimelineCheckIn[], string | undefined>({
      source: this.checkIns,
      computation: (checkIns, previous) =>
        checkIns.find(({ id }) => id === previous?.value)?.id ?? byDefault(checkIns)?.id,
    });
  }
}
