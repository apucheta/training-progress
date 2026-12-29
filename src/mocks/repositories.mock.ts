import { signal } from '@angular/core';
import { AuthUser } from '../app/domain/models';
import { mockCheckIns } from './check-ins.mock';
import { mockWeightEntries } from './weight-entries.mock';
import { mockProfile } from './weight-goals.mock';

export const createMockAuthGateway = (
  user: AuthUser | null = { id: 'user-1', email: 'boxer@example.test' },
) => ({
  ready: Promise.resolve(),
  user: signal<AuthUser | null>(user),
  signIn: vi.fn().mockResolvedValue(undefined),
  signOut: vi.fn().mockResolvedValue(undefined),
});

export const createMockWeightRepository = () => ({
  list: vi.fn().mockResolvedValue(mockWeightEntries),
  save: vi.fn().mockResolvedValue(undefined),
  remove: vi.fn().mockResolvedValue(undefined),
});

export const createMockWeightGoalRepository = () => ({
  list: vi.fn().mockResolvedValue([]),
  add: vi.fn().mockResolvedValue(undefined),
  remove: vi.fn().mockResolvedValue(undefined),
});

export const createMockProfileRepository = () => ({
  get: vi.fn().mockResolvedValue(mockProfile),
  save: vi.fn().mockResolvedValue(undefined),
});

export const createMockCheckInRepository = () => ({
  list: vi.fn().mockResolvedValue(mockCheckIns),
  create: vi.fn().mockResolvedValue(undefined),
  update: vi.fn().mockResolvedValue(undefined),
  remove: vi.fn().mockResolvedValue(undefined),
});

export const createMockTrainingSessionRepository = () => ({
  list: vi.fn().mockResolvedValue([
    {
      id: 't1',
      trainedOn: '2027-01-05',
      activity: 'Boxeo',
      durationMinutes: 60,
      feeling: 4,
      note: 'Jab and footwork',
    },
  ]),
  add: vi.fn().mockResolvedValue(undefined),
  update: vi.fn().mockResolvedValue(undefined),
  remove: vi.fn().mockResolvedValue(undefined),
});
