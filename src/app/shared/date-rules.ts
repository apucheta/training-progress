import { required, SchemaPath, validate } from '@angular/forms/signals';
import { today } from '../domain/local-date';

export const pastOrToday = (path: SchemaPath<string>): void => {
  required(path, { message: 'Falta la fecha' });
  validate(path, ({ value }) =>
    value() > today() ? { kind: 'future', message: 'La fecha no puede ser futura' } : undefined,
  );
};
