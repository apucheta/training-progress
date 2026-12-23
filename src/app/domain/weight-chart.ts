import { formatWeightTick } from './format-weight';
import { formatShortDate, fromDayNumber, toDayNumber } from './local-date';
import { WeightEntry } from './models';

export interface ChartPoint {
  entry: WeightEntry;
  x: number;
  y: number;
}

export interface WeightChart {
  points: ChartPoint[];
  path: string;
  plot: { left: number; right: number; top: number; bottom: number };
  xTicks: { x: number; label: string }[];
  yTicks: { y: number; label: string }[];
}

const MARGIN = { left: 44, right: 52, top: 16, bottom: 28 };
const TICK_STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100];
const MAX_Y_INTERVALS = 5;
const MIN_X_TICK_SPACING = 80;

export const buildWeightChart = (
  entries: readonly WeightEntry[],
  size: { width: number; height: number },
): WeightChart | null => {
  if (entries.length === 0) return null;

  const sorted = [...entries].sort((a, b) => a.measuredOn.localeCompare(b.measuredOn));
  const plot = {
    left: MARGIN.left,
    right: Math.max(size.width - MARGIN.right, MARGIN.left + 1),
    top: MARGIN.top,
    bottom: size.height - MARGIN.bottom,
  };

  const weights = sorted.map((entry) => entry.weightKg);
  const lowest = Math.min(...weights);
  const highest = Math.max(...weights);
  const intervalsFor = (step: number) => Math.ceil(highest / step) - Math.floor(lowest / step);
  const step = TICK_STEPS.find((candidate) => intervalsFor(candidate) <= MAX_Y_INTERVALS) ?? 100;
  const floor = Math.floor(lowest / step) * step;
  const ceiling = Math.max(Math.ceil(highest / step) * step, floor + step);
  const toY = (weight: number) =>
    plot.bottom - ((weight - floor) / (ceiling - floor)) * (plot.bottom - plot.top);

  const firstDay = toDayNumber(sorted[0].measuredOn);
  const totalDays = toDayNumber(sorted[sorted.length - 1].measuredOn) - firstDay;
  const toX = (day: number) =>
    totalDays === 0
      ? (plot.left + plot.right) / 2
      : plot.left + ((day - firstDay) / totalDays) * (plot.right - plot.left);

  const points = sorted.map((entry) => ({
    entry,
    x: toX(toDayNumber(entry.measuredOn)),
    y: toY(entry.weightKg),
  }));

  const xIntervals = Math.max(
    1,
    Math.min(4, totalDays, Math.floor((plot.right - plot.left) / MIN_X_TICK_SPACING)),
  );
  const tickDays = new Set(
    Array.from(
      { length: xIntervals + 1 },
      (_, index) => firstDay + Math.round((totalDays * index) / xIntervals),
    ),
  );

  return {
    points,
    path: points
      .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
      .join(' '),
    plot,
    xTicks: [...tickDays].map((day) => ({
      x: toX(day),
      label: formatShortDate(fromDayNumber(day)),
    })),
    yTicks: Array.from({ length: Math.round((ceiling - floor) / step) + 1 }, (_, index) => {
      const weight = floor + index * step;
      return { y: toY(weight), label: step < 1 ? formatWeightTick(weight) : String(weight) };
    }),
  };
};
