import { computed, effect, linkedSignal, resource, Signal, signal } from '@angular/core';
import { errorMessage } from './error-message';
import { onResume } from './on-resume';

export interface ListResource<T> {
  items: Signal<T[]>;
  isLoading: Signal<boolean>;
  error: Signal<string>;
  refresh(): void;
}

export const listResource = <T>(
  load: () => Promise<T[]>,
  options: { refreshAfterMs?: number } = {},
): ListResource<T> => {
  let loadedAt = Date.now();
  const source = resource({
    loader: async () => {
      const items = await load();
      loadedAt = Date.now();
      return items;
    },
  });
  const isStale = signal(false);
  const refresh = () => {
    if (!source.reload()) isStale.set(true);
  };

  effect(() => {
    if (isStale() && !source.isLoading()) {
      isStale.set(false);
      source.reload();
    }
  });

  const { refreshAfterMs } = options;
  if (refreshAfterMs !== undefined) {
    onResume(() => {
      if (Date.now() - loadedAt > refreshAfterMs) refresh();
    });
  }

  return {
    items: linkedSignal<T[] | undefined, T[]>({
      source: () => (source.hasValue() ? source.value() : undefined),
      computation: (items, previous) => items ?? previous?.value ?? [],
    }).asReadonly(),
    isLoading: source.isLoading,
    error: computed(() => (source.error() ? errorMessage(source.error()) : '')),
    refresh,
  };
};
