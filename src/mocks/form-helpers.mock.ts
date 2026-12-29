import { ComponentFixture } from '@angular/core/testing';

export const typeInto = (
  fixture: ComponentFixture<unknown>,
  selector: string,
  value: string,
): void => {
  const control = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(selector)!;
  control.value = value;
  control.dispatchEvent(new Event('input', { bubbles: true }));
  control.dispatchEvent(new Event('change', { bubbles: true }));
};

export const submitForm = async (
  fixture: ComponentFixture<unknown>,
  selector = 'form',
): Promise<void> => {
  (fixture.nativeElement as HTMLElement)
    .querySelector(selector)!
    .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await fixture.whenStable();
};
