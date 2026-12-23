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
});
