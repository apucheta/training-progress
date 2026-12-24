import { formatWeightTick } from './format-weight';
import { formatShortDate, fromDayNumber, toDayNumber } from './local-date';
import { WeightEntry, WeightRange } from './models';

export interface ChartPoint {
  entry: WeightEntry;
  x: number;
  y: number;
  isAchieved: boolean;
}

export interface ChartGoal {
  achievedUntil?: string | null;
  targetKg?: number | null;
  range?: WeightRange | null;
}

export interface WeightChart {
  points: ChartPoint[];
  achievedPath: string;
  pendingPath: string;
  target: { y: number; weightKg: number } | null;
  range: { top: number; bottom: number } | null;
  plot: { left: number; right: number; top: number; bottom: number };
  xTicks: { x: number; label: string }[];
  yTicks: { y: number; label: string }[];
}

const MARGIN = { left: 44, right: 52, top: 16, bottom: 28 };
const TICK_STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100];
const MAX_Y_INTERVALS = 5;
const MIN_X_TICK_SPACING = 80;

const MIN_VISIBLE_RANGE_KG = 2;

const nearestEdges = (range: WeightRange, lowest: number, highest: number): number[] => {
  const { minKg, maxKg } = range;
  if (lowest > maxKg - MIN_VISIBLE_RANGE_KG) return [Math.max(minKg, maxKg - MIN_VISIBLE_RANGE_KG)];
  if (highest < minKg + MIN_VISIBLE_RANGE_KG)
    return [Math.min(maxKg, minKg + MIN_VISIBLE_RANGE_KG)];
  return [];
};

const toPath = (points: readonly ChartPoint[]): string =>
  points
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');

export const buildWeightChart = (
  entries: readonly WeightEntry[],
  size: { width: number; height: number },
  { achievedUntil = null, targetKg = null, range = null }: ChartGoal = {},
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
  if (targetKg !== null) weights.push(targetKg);
  if (range) weights.push(...nearestEdges(range, Math.min(...weights), Math.max(...weights)));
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
    isAchieved: achievedUntil !== null && entry.measuredOn <= achievedUntil,
  }));
  const achieved = points.filter(({ isAchieved }) => isAchieved);
  const pending = points.slice(Math.max(achieved.length - 1, 0));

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
    achievedPath: toPath(achieved),
    pendingPath: pending.every(({ isAchieved }) => isAchieved) ? '' : toPath(pending),
    target: targetKg === null ? null : { y: toY(targetKg), weightKg: targetKg },
    range: range
      ? { top: toY(Math.min(range.maxKg, ceiling)), bottom: toY(Math.max(range.minKg, floor)) }
      : null,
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
