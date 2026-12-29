const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const LONG_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const toLocalDate = (date: Date): string => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const today = (): string => toLocalDate(new Date());

export const formatShortDate = (value: string): string => {
  const [, month, day] = value.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]}`;
};

export const formatLocalDate = (value: string): string =>
  `${formatShortDate(value)} ${value.slice(0, 4)}`;

export const formatMonth = (value: string): string => {
  const [year, month] = value.split('-').map(Number);
  return `${LONG_MONTHS[month - 1]} ${year}`;
};

export const toDayNumber = (value: string): number => Date.parse(`${value}T00:00:00Z`) / 86_400_000;

export const fromDayNumber = (day: number): string =>
  new Date(day * 86_400_000).toISOString().slice(0, 10);
