import { DestroyRef, inject, Signal, WritableSignal } from '@angular/core';
import { today } from '../domain/local-date';
import { onResume } from './on-resume';

const CHECK_INTERVAL_MS = 30_000;

interface DateField {
  value: WritableSignal<string>;
  dirty: Signal<boolean>;
}

export const followToday = (field: () => DateField, isActive = () => true): void => {
  let lastToday = today();
  const update = () => {
    const current = today();
    if (current === lastToday) return;
    const { value, dirty } = field();
    if (isActive() && !dirty() && value() === lastToday) value.set(current);
    lastToday = current;
  };
  onResume(update);
  const timer = setInterval(update, CHECK_INTERVAL_MS);
  inject(DestroyRef).onDestroy(() => clearInterval(timer));
};
