import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatLocalDate, formatShortDate } from '../../domain/local-date';
import { TrainingSession } from '../../domain/models';
import { recentTraining, TrainingDay } from '../../domain/training-log';

const WEEKDAYS = [
  { short: 'L', long: 'Lunes' },
  { short: 'M', long: 'Martes' },
  { short: 'M', long: 'Miércoles' },
  { short: 'J', long: 'Jueves' },
  { short: 'V', long: 'Viernes' },
  { short: 'S', long: 'Sábado' },
  { short: 'D', long: 'Domingo' },
];

@Component({
  selector: 'app-training-calendar',
  imports: [RouterLink],
  template: `
    <h2>{{ headline() }}</h2>
    @if (isEmpty()) {
      <p class="muted">
        <a routerLink="/training">Anotar el primero</a> para verlo marcado en el calendario.
      </p>
    } @else {
      <p class="muted">{{ detail() }}</p>
    }
    <table>
      <caption class="visually-hidden">
        Días entrenados,
        {{
          period()
        }}
      </caption>
      <thead>
        <tr>
          @for (weekday of weekdays; track weekday.long) {
            <th scope="col" [attr.aria-label]="weekday.long">{{ weekday.short }}</th>
          }
        </tr>
      </thead>
      <tbody>
        @for (week of training().weeks; track week[0].date) {
          <tr>
            @for (day of week; track day.date) {
              <td [attr.aria-current]="day.isToday ? 'date' : null">
                <span
                  class="day"
                  [class.trained]="day.activities.length > 0"
                  [class.today]="day.isToday"
                  [class.future]="day.isFuture"
                  >{{ dayOfMonth(day) }}</span
                >
                @if (day.activities.length > 0) {
                  <span class="visually-hidden">, entrenaste: {{ day.activities.join(', ') }}</span>
                }
              </td>
            }
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    :host {
      display: block;
    }
    h2 {
      margin: 0;
      font-size: 1.375rem;
      line-height: 1.2;
      letter-spacing: -0.01em;
      text-wrap: balance;
    }
    p {
      margin: 2px 0 8px;
      font-size: 0.9375rem;
    }
    table {
      table-layout: fixed;
    }
    th,
    td,
    td:last-child {
      padding: 1.5px 0;
      text-align: center;
      border: 0;
    }
    th {
      font-size: 0.75rem;
      font-weight: 400;
      color: var(--text-muted);
    }
    .day {
      display: inline-grid;
      place-items: center;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      font-size: 0.9375rem;
    }
    .future {
      color: var(--text-muted);
    }
    .today {
      font-weight: 700;
      outline: 1.5px solid var(--text);
      outline-offset: -1.5px;
    }
    .trained {
      font-weight: 700;
      color: var(--on-accent);
      background: var(--accent);
    }
    .trained.today {
      width: 28px;
      height: 28px;
      margin: 3px;
      outline-offset: 1.5px;
    }
    @media (prefers-reduced-motion: no-preference) {
      .trained {
        animation: fill 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes fill {
        from {
          transform: scale(0.7);
        }
      }
    }
  `,
})
export class TrainingCalendar {
  readonly sessions = input.required<TrainingSession[]>();
  readonly today = input.required<string>();
  readonly isLoading = input(false);

  protected readonly weekdays = WEEKDAYS;
  protected readonly training = computed(() => recentTraining(this.sessions(), this.today()));
  protected readonly isEmpty = computed(
    () => !this.isLoading() && this.training().lastTrainedOn === null,
  );
  protected readonly headline = computed(() => {
    const { count, weekCount, lastTrainedOn } = this.training();
    if (lastTrainedOn === null) {
      return this.isLoading() ? 'Tus últimas semanas' : 'Todavía no hay entrenamientos';
    }
    if (count === 0) return `Último entrenamiento: ${formatLocalDate(lastTrainedOn)}`;
    const trainings = `${count} ${count === 1 ? 'entrenamiento' : 'entrenamientos'}`;
    return weekCount === 1 ? `${trainings} esta semana` : `${trainings} en ${weekCount} semanas`;
  });
  protected readonly detail = computed(() =>
    this.training().count === 0 && !this.isLoading()
      ? 'El próximo queda marcado en verde'
      : 'Los puntos verdes son los días que entrenaste',
  );
  protected readonly period = computed(() => {
    const days = this.training().weeks.flat();
    return `del ${formatShortDate(days[0].date)} al ${formatShortDate(days[days.length - 1].date)}`;
  });

  protected dayOfMonth({ date }: TrainingDay): number {
    return Number(date.slice(8));
  }
}
