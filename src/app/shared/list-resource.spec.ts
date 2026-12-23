import { TestBed } from '@angular/core/testing';
import { listResource } from './list-resource';

describe('listResource', () => {
  it('loads again when a change is saved while the first load is still running', async () => {
    const stored = ['first'];
    const pending: (() => void)[] = [];
    const loader = vi.fn(() => {
      const snapshot = [...stored];
      return new Promise<string[]>((resolve) => pending.push(() => resolve(snapshot)));
    });
    const list = TestBed.runInInjectionContext(() => listResource(loader));
    await vi.waitFor(() => {
      TestBed.tick();
      expect(pending.length).toBe(1);
    });

    stored.push('second');
    list.refresh();
    pending[0]();
    await vi.waitFor(() => {
      TestBed.tick();
      expect(pending.length).toBe(2);
    });
    pending[1]();
    await vi.waitFor(() => expect(list.items()).toEqual(['first', 'second']));
  });
});
