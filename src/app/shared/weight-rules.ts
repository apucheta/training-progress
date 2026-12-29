import { max, min, required, SchemaPath } from '@angular/forms/signals';
import { WEIGHT_LIMITS_KG } from '../domain/models';

export const REPLACE_UNKNOWN = 'Si ese dia ya tiene un peso, al guardar se reemplaza.';

export const weightLimits = (path: SchemaPath<number | null>): void => {
  min(path, WEIGHT_LIMITS_KG.min, { message: `No puede ser menor que ${WEIGHT_LIMITS_KG.min} kg` });
  max(path, WEIGHT_LIMITS_KG.max, { message: `No puede ser mayor que ${WEIGHT_LIMITS_KG.max} kg` });
};

export const validWeight = (path: SchemaPath<number | null>): void => {
  required(path, { message: 'Falta el peso' });
  weightLimits(path);
};
