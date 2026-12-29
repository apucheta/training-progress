import { afterNextRender, ElementRef, inject, Injector } from '@angular/core';

interface FieldWithErrors {
  errorSummary(): readonly { fieldTree(): { focusBoundControl(): void } }[];
}

export const focusFirstError = (field: () => FieldWithErrors): void =>
  field().errorSummary()[0]?.fieldTree().focusBoundControl();

export const focusOnOpen = (target: () => ElementRef<HTMLElement>): void => {
  afterNextRender(() => {
    const element = target().nativeElement;
    element.focus({ preventScroll: true });
    element.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  });
};

export const focusAfterRender = (): ((selector: string) => void) => {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const injector = inject(Injector);
  return (selector) => {
    afterNextRender(() => host.querySelector<HTMLElement>(selector)?.focus(), { injector });
  };
};
