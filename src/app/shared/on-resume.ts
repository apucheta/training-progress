import { DestroyRef, inject } from '@angular/core';

export const onResume = (action: () => void): void => {
  const run = () => {
    if (document.visibilityState === 'visible') action();
  };
  document.addEventListener('visibilitychange', run);
  inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', run));
};
