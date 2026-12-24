import { Component, inject, signal } from '@angular/core';
import { APP_ICONS, AppIcon, AppIconId, iconUrl } from '../../core/app-icon';
import { ProfileRepository } from '../../domain/repositories';
import { listResource } from '../../shared/list-resource';
import { ProfileForm } from './profile-form';

@Component({
  selector: 'app-settings-page',
  imports: [ProfileForm],
  template: `
    <h1>Ajustes</h1>
    <h2>Perfil</h2>
    @if (profiles.error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    } @else if (!profiles.isLoading()) {
      <app-profile-form
        [profile]="profiles.items()[0] ?? null"
        (edited)="isSaved.set(false)"
        (saved)="isSaved.set(true)"
      />
      @if (isSaved()) {
        <p role="status">Perfil guardado.</p>
      }
    } @else {
      <p class="muted">Cargando…</p>
    }

    <h2 id="icon-title">Icono de la app</h2>
    <div class="icons" role="radiogroup" aria-labelledby="icon-title">
      @for (icon of icons; track icon.id) {
        <label>
          <input
            type="radio"
            name="icon"
            [value]="icon.id"
            [checked]="icon.id === current()"
            (change)="choose(icon.id)"
          />
          <img [src]="iconUrl(icon.id)" alt="" width="64" height="64" />
          {{ icon.label }}
        </label>
      }
    </div>
    @if (hasChangedIcon()) {
      <p role="status">
        El icono ya cambia dentro de la app. Para verlo en la pantalla de inicio hay que desinstalar
        la app y volver a instalarla desde este mismo navegador. Los datos no se pierden.
      </p>
    }
  `,
  styles: `
    .icons {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
      gap: 12px;
    }
    label {
      position: relative;
      justify-items: center;
      padding: 12px 4px;
      background: var(--surface);
      border: 2px solid var(--line);
      border-radius: 14px;
      cursor: pointer;
    }
    label:has(:checked) {
      color: var(--text);
      font-weight: 600;
      border-color: var(--accent);
    }
    label:has(:focus-visible) {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    input {
      position: absolute;
      inset: 0;
      opacity: 0;
      cursor: pointer;
    }
    img {
      border-radius: 16px;
    }
  `,
})
export class SettingsPage {
  private readonly repository = inject(ProfileRepository);
  private readonly appIcon = inject(AppIcon);
  protected readonly profiles = listResource(async () => {
    const profile = await this.repository.get();
    return profile ? [profile] : [];
  });
  protected readonly isSaved = signal(false);
  protected readonly icons = APP_ICONS;
  protected readonly iconUrl = iconUrl;
  protected readonly current = this.appIcon.current;
  protected readonly hasChangedIcon = signal(false);

  protected choose(id: AppIconId): void {
    this.appIcon.choose(id);
    this.hasChangedIcon.set(true);
  }
}
