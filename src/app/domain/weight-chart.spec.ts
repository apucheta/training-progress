import { mockWeightEntries } from '../../mocks/weight-entries.mock';
import { buildWeightChart } from './weight-chart';

describe('buildWeightChart', () => {
  const size = { width: 600, height: 240 };

  it('returns nothing to draw without entries', () => {
    expect(buildWeightChart([], size)).toBeNull();
  });

  it('spaces points by elapsed time and not by position in the list', () => {
    const [first, second, third] = buildWeightChart(mockWeightEntries, size)!.points;
    expect((second.x - first.x) / (third.x - first.x)).toBeCloseTo(7 / 28);
  });

  it('sorts entries by date', () => {
    const chart = buildWeightChart([...mockWeightEntries].reverse(), size)!;
    expect(chart.points.map((point) => point.entry.id)).toEqual(['w1', 'w2', 'w3']);
  });

  it('draws a lower weight further down and keeps every point inside the plot', () => {
    const { points, plot } = buildWeightChart(mockWeightEntries, size)!;
    expect(points[2].y).toBeGreaterThan(points[0].y);
    for (const { x, y } of points) {
      expect(x).toBeGreaterThanOrEqual(plot.left);
      expect(x).toBeLessThanOrEqual(plot.right);
      expect(y).toBeGreaterThanOrEqual(plot.top);
      expect(y).toBeLessThanOrEqual(plot.bottom);
    }
  });

  it('centers a single entry and labels its date once', () => {
    const { points, plot, xTicks } = buildWeightChart([mockWeightEntries[0]], size)!;
    expect(points[0].x).toBe((plot.left + plot.right) / 2);
    expect(xTicks.length).toBe(1);
  });

  it('uses unique and evenly spaced weight ticks when the weight never changes', () => {
    const flat = mockWeightEntries.map((entry) => ({ ...entry, weightKg: 80 }));
    const labels = buildWeightChart(flat, size)!.yTicks.map((tick) => tick.label);
    expect(new Set(labels).size).toBe(labels.length);
    expect(labels.length).toBeGreaterThan(1);
  });

  it('draws the whole line as pending without an achieved stage', () => {
    const chart = buildWeightChart(mockWeightEntries, size)!;
    expect(chart.achievedPath).toBe('');
    expect(chart.pendingPath.match(/[ML]/g)).toHaveLength(3);
  });

  it('splits the line at the achieved date, joined at that record', () => {
    const chart = buildWeightChart(mockWeightEntries, size, { achievedUntil: '2027-01-11' })!;
    const join = `${chart.points[1].x.toFixed(1)} ${chart.points[1].y.toFixed(1)}`;
    expect(chart.achievedPath.endsWith(`L${join}`)).toBe(true);
    expect(chart.pendingPath.startsWith(`M${join}`)).toBe(true);
    expect(chart.points.map(({ isAchieved }) => isAchieved)).toEqual([true, true, false]);
  });

  it('leaves nothing pending when the last record achieved the stage', () => {
    const chart = buildWeightChart(mockWeightEntries, size, { achievedUntil: '2027-02-01' })!;
    expect(chart.pendingPath).toBe('');
  });

  it('keeps the target and the visible part of the healthy range inside the plot', () => {
    const { target, range, plot, points } = buildWeightChart(mockWeightEntries, size, {
      targetKg: 76.3,
      range: { minKg: 56.7, maxKg: 76.3 },
    })!;
    expect(target!.y).toBeGreaterThan(points[2].y);
    expect(target!.y).toBeLessThanOrEqual(plot.bottom);
    expect(range!.top).toBeCloseTo(target!.y);
    expect(range!.bottom).toBe(plot.bottom);
  });

  it.each([
    ['below', { minKg: 56, maxKg: 76 }],
    ['above', { minKg: 90, maxKg: 110 }],
  ])('shows the edge of a healthy range far %s the weights', (_, range) => {
    const chart = buildWeightChart(mockWeightEntries, size, { range })!;
    expect(chart.range!.bottom - chart.range!.top).toBeGreaterThan(5);
    expect(chart.range!.top).toBeGreaterThanOrEqual(chart.plot.top);
    expect(chart.range!.bottom).toBeLessThanOrEqual(chart.plot.bottom);
  });

  it('has no range or target to draw without a goal', () => {
    const chart = buildWeightChart(mockWeightEntries, size)!;
    expect(chart.range).toBeNull();
    expect(chart.target).toBeNull();
  });
});
