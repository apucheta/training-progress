const weightFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
const distanceFormat = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});
const tickFormat = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 1 });
const changeFormat = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});

export const formatWeight = (weightKg: number): string => weightFormat.format(weightKg);

export const formatWeightTick = (weightKg: number): string => tickFormat.format(weightKg);

export const formatWeightChange = (changeKg: number): string => changeFormat.format(changeKg);

export const formatWeightDistance = (distanceKg: number): string =>
  distanceFormat.format(distanceKg);
