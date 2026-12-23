import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { formatWeight, formatWeightChange } from '../../domain/format-weight';
import { formatLocalDate, today } from '../../domain/local-date';
import { WeightEntry } from '../../domain/models';
import { WeightRepository } from '../../domain/repositories';
import { pastOrToday } from '../../shared/date-rules';
import { errorMessage } from '../../shared/error-message';
import { followToday } from '../../shared/follow-today';
import { listResource } from '../../shared/list-resource';
import { FieldError } from '../../shared/field-error';
import { validWeight } from '../../shared/weight-rules';
import { WeightChartView } from './weight-chart';

const emptyForm = () => ({ measuredOn: today(), weightKg: null as number | null });

@Component({
  selector: 'app-weight-page',
  imports: [FieldError, FormField, FormRoot, WeightChartView],
  template: `
    <h1>Peso</h1>
    @if (error() || loadError(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
    @if (entries().length > 0) {
      <section class="card">
        <p class="headline">
          <strong>{{ formatWeight(entries()[0].weightKg) }} kg</strong>
          <span class="muted">{{ changeSinceStart() }}</span>
        </p>
        <app-weight-chart [entries]="entries()" />
      </section>
    } @else if (weights.isLoading()) {
      <p class="muted">Cargando…</p>
    } @else if (!loadError()) {
      <p class="muted">Con el primer peso guardado aparece el progreso.</p>
    }

    <form class="card inline" [formRoot]="entryForm">
      <div>
        <label>Fecha <input type="date" [formField]="entryForm.measuredOn" /></label>
        <app-field-error [field]="entryForm.measuredOn" />
      </div>
      <div>
        <label
          >Peso (kg)
          <input type="number" step="0.1" inputmode="decimal" [formField]="entryForm.weightKg"
        /></label>
        <app-field-error [field]="entryForm.weightKg" />
      </div>
      <button type="submit" [disabled]="entryForm().submitting()">Guardar peso</button>
    </form>

    @if (entries().length > 0) {
      <h2>Historial</h2>
      <table>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Peso</th>
            <th><span class="visually-hidden">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          @for (entry of entries(); track entry.id) {
            <tr>
              <td>{{ formatDate(entry.measuredOn) }}</td>
              <td>{{ formatWeight(entry.weightKg) }} kg</td>
              <td>
                <button
                  type="button"
                  class="quiet"
                  [attr.aria-label]="'Borrar el peso del ' + formatDate(entry.measuredOn)"
                  (click)="remove(entry)"
                >
                  Borrar
                </button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    }
  `,
  styles: `
    .headline {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 12px;
      margin: 0 0 16px;
    }
    .headline strong {
      white-space: nowrap;
      font-size: 2rem;
    }
  `,
})
export class WeightPage {
  private readonly repository = inject(WeightRepository);
  protected readonly weights = listResource(() => this.repository.list());
  protected readonly entries = this.weights.items;
  protected readonly loadError = this.weights.error;
  protected readonly error = signal('');
  protected readonly formatDate = formatLocalDate;
  protected readonly formatWeight = formatWeight;

  protected readonly entryForm = form(
    signal(emptyForm()),
    (path) => {
      pastOrToday(path.measuredOn);
      validWeight(path.weightKg);
    },
    { submission: { action: () => this.save() } },
  );

  protected readonly changeSinceStart = computed(() => {
    const entries = this.entries();
    if (entries.length < 2) return '';
    const first = entries[entries.length - 1];
    const change = entries[0].weightKg - first.weightKg;
    return `${formatWeightChange(change)} kg desde el ${formatLocalDate(first.measuredOn)}`;
  });

  constructor() {
    followToday(this.entryForm.measuredOn);
  }

  private async save(): Promise<void> {
    const { measuredOn, weightKg } = this.entryForm().value();
    await this.run(async () => {
      await this.repository.save({ measuredOn, weightKg: weightKg! });
      this.entryForm().reset(emptyForm());
    });
  }

  protected async remove(entry: WeightEntry): Promise<void> {
    if (!confirm(`¿Borrar el peso del ${formatLocalDate(entry.measuredOn)}?`)) return;
    await this.run(() => this.repository.remove(entry.id));
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.error.set('');
    try {
      await action();
      this.weights.refresh();
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
  }
}
