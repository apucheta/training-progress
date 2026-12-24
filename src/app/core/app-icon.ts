import { DOCUMENT, inject, Injectable, signal } from '@angular/core';

export const APP_ICONS = [
  { id: 'progress', label: 'Progreso', manifest: 'manifest.webmanifest' },
  { id: 'glove', label: 'Guante', manifest: 'manifest-glove.webmanifest' },
  { id: 'dumbbell', label: 'Pesa', manifest: 'manifest-dumbbell.webmanifest' },
  { id: 'shoe', label: 'Zapatilla', manifest: 'manifest-shoe.webmanifest' },
  { id: 'bike', label: 'Bicicleta', manifest: 'manifest-bike.webmanifest' },
  { id: 'heart', label: 'Salud', manifest: 'manifest-heart.webmanifest' },
] as const;

export type AppIconId = (typeof APP_ICONS)[number]['id'];

const STORAGE_KEY = 'app-icon';

export const iconUrl = (id: AppIconId): string => `icons/${id}.svg`;

@Injectable({ providedIn: 'root' })
export class AppIcon {
  private readonly document = inject(DOCUMENT);
  private readonly selected = signal(this.stored());
  readonly current = this.selected.asReadonly();

  constructor() {
    this.apply();
  }

  choose(id: AppIconId): void {
    this.selected.set(id);
    this.apply();
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      return;
    }
  }

  private stored(): AppIconId {
    try {
      const id = localStorage.getItem(STORAGE_KEY);
      return APP_ICONS.find((icon) => icon.id === id)?.id ?? 'progress';
    } catch {
      return 'progress';
    }
  }

  private apply(): void {
    const { id, manifest } = APP_ICONS.find((icon) => icon.id === this.selected())!;
    this.link('icon', iconUrl(id));
    this.link('manifest', manifest);
  }

  private link(rel: string, href: string): void {
    const link = this.document.querySelector(`link[rel=${rel}]`);
    if (link && link.getAttribute('href') !== href) link.setAttribute('href', href);
  }
}
