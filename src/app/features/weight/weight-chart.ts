import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { formatWeight } from '../../domain/format-weight';
import { formatLocalDate } from '../../domain/local-date';
import { WeightEntry } from '../../domain/models';
import { buildWeightChart } from '../../domain/weight-chart';

const HEIGHT = 240;
const TOOLTIP_HALF_WIDTH = 56;

@Component({
  selector: 'app-weight-chart',
  template: `
    @if (chart(); as chart) {
      <svg
        [attr.viewBox]="'0 0 ' + width() + ' ' + height"
        [attr.height]="height"
        width="100%"
        role="img"
        tabindex="0"
        [attr.aria-label]="summary()"
        (pointermove)="selectNearest($event)"
        (pointerdown)="selectNearest($event)"
        (pointerleave)="activeIndex.set(null)"
        (focus)="selectLast()"
        (blur)="activeIndex.set(null)"
        (keydown.arrowleft)="move(-1, $event)"
        (keydown.arrowright)="move(1, $event)"
      >
        @for (tick of chart.yTicks; track tick.label) {
          <line
            class="grid"
            [attr.x1]="chart.plot.left"
            [attr.x2]="chart.plot.right"
            [attr.y1]="tick.y"
            [attr.y2]="tick.y"
          />
          <text [attr.x]="chart.plot.left - 8" [attr.y]="tick.y + 4" text-anchor="end">
            {{ tick.label }}
          </text>
        }
        @for (tick of chart.xTicks; track tick.x) {
          <text [attr.x]="tick.x" [attr.y]="height - 6" text-anchor="middle">{{ tick.label }}</text>
        }
        @if (active(); as point) {
          <line
            class="crosshair"
            [attr.x1]="point.x"
            [attr.x2]="point.x"
            [attr.y1]="chart.plot.top"
            [attr.y2]="chart.plot.bottom"
          />
        }
        <path [attr.d]="chart.path" />
        @if (last(); as point) {
          <circle [attr.cx]="point.x" [attr.cy]="point.y" r="4" />
          <text class="value" [attr.x]="point.x + 9" [attr.y]="point.y + 4">
            {{ formatWeight(point.entry.weightKg) }}
          </text>
        }
        @if (active(); as point) {
          <circle [attr.cx]="point.x" [attr.cy]="point.y" r="5" />
        }
      </svg>
      @if (active(); as point) {
        <div class="tooltip" role="status" [style.left.px]="tooltipLeft()">
          <strong>{{ formatWeight(point.entry.weightKg) }} kg</strong>
          <span>{{ formatDate(point.entry.measuredOn) }}</span>
        </div>
      }
    }
  `,
  styles: `
    :host {
      display: block;
      position: relative;
    }
    svg {
      display: block;
      touch-action: pan-y;
    }
    text {
      fill: var(--text-muted);
      font-size: 12px;
      font-variant-numeric: tabular-nums;
    }
    .value {
      fill: var(--text);
      font-weight: 600;
    }
    .grid {
      stroke: var(--line);
    }
    .crosshair {
      stroke: var(--text-muted);
    }
    path {
      fill: none;
      stroke: var(--accent);
      stroke-width: 2;
      stroke-linejoin: round;
      stroke-linecap: round;
    }
    circle {
      fill: var(--accent);
      stroke: var(--surface);
      stroke-width: 2;
    }
    .tooltip {
      position: absolute;
      top: -12px;
      width: 112px;
      margin-left: -56px;
      padding: 6px 8px;
      display: grid;
      text-align: center;
      font-size: 12px;
      color: var(--text-muted);
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 8px;
      pointer-events: none;
    }
    .tooltip strong {
      color: var(--text);
      font-size: 14px;
    }
  `,
})
export class WeightChartView {
  readonly entries = input.required<WeightEntry[]>();

  protected readonly height = HEIGHT;
  protected readonly width = signal(360);
  protected readonly activeIndex = signal<number | null>(null);
  protected readonly chart = computed(() =>
    buildWeightChart(this.entries(), { width: this.width(), height: HEIGHT }),
  );
  protected readonly last = computed(() => this.chart()?.points.at(-1));
  protected readonly active = computed(() => {
    const index = this.activeIndex();
    return index === null ? undefined : this.chart()?.points[index];
  });
  protected readonly tooltipLeft = computed(() =>
    Math.min(
      Math.max(this.active()?.x ?? 0, TOOLTIP_HALF_WIDTH),
      this.width() - TOOLTIP_HALF_WIDTH,
    ),
  );
  protected readonly summary = computed(() => {
    const points = this.chart()?.points ?? [];
    if (points.length === 0) return '';
    const describe = ({ weightKg, measuredOn }: WeightEntry) =>
      `${formatWeight(weightKg)} kg el ${formatLocalDate(measuredOn)}`;
    return `Peso en el tiempo, de ${describe(points[0].entry)} a ${describe(points[points.length - 1].entry)}`;
  });
  protected readonly formatDate = formatLocalDate;
  protected readonly formatWeight = formatWeight;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new ResizeObserver(([entry]) =>
        this.width.set(entry.contentRect.width || 360),
      );
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected selectNearest(event: PointerEvent): void {
    const points = this.chart()?.points ?? [];
    const x = event.clientX - (event.currentTarget as SVGElement).getBoundingClientRect().left;
    const distances = points.map((point) => Math.abs(point.x - x));
    this.activeIndex.set(distances.indexOf(Math.min(...distances)));
  }

  protected selectLast(): void {
    if (this.activeIndex() === null) this.activeIndex.set(this.entries().length - 1);
  }

  protected move(step: number, event: Event): void {
    event.preventDefault();
    const lastIndex = this.entries().length - 1;
    this.activeIndex.update((index) =>
      Math.min(Math.max((index ?? lastIndex) + step, 0), lastIndex),
    );
  }
}
