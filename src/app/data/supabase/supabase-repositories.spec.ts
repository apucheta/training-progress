import { TestBed } from '@angular/core/testing';
import { createMockAuthGateway } from '../../../mocks/repositories.mock';
import { createMockSupabase, MockReply, RecordedRequest } from '../../../mocks/supabase-fetch.mock';
import { AuthGateway } from '../../domain/repositories';
import { SUPABASE_CLIENT } from './supabase-client';
import { SupabaseCheckInRepository } from './supabase-check-in.repository';
import { SupabaseTrainingSessionRepository } from './supabase-training-session.repository';
import { SupabaseWeightRepository } from './supabase-weight.repository';

const setup = (reply: (request: RecordedRequest) => MockReply) => {
  const { client, requests } = createMockSupabase(reply);
  TestBed.configureTestingModule({
    providers: [
      { provide: SUPABASE_CLIENT, useValue: client },
      { provide: AuthGateway, useValue: createMockAuthGateway() },
      SupabaseWeightRepository,
      SupabaseCheckInRepository,
      SupabaseTrainingSessionRepository,
    ],
  });
  return requests;
};

describe('SupabaseWeightRepository', () => {
  it('maps rows to weight entries', async () => {
    setup(() => ({ body: [{ id: 'w1', measured_on: '2027-01-04', weight_kg: 82.4 }] }));
    expect(await TestBed.inject(SupabaseWeightRepository).list()).toEqual([
      { id: 'w1', measuredOn: '2027-01-04', weightKg: 82.4 },
    ]);
  });

  it('replaces the weight already stored for the same day', async () => {
    const requests = setup(() => ({ status: 201 }));
    await TestBed.inject(SupabaseWeightRepository).save({
      measuredOn: '2027-01-04',
      weightKg: 82.4,
    });
    expect(requests[0].body).toEqual({ measured_on: '2027-01-04', weight_kg: 82.4 });
    expect(requests[0].query.get('on_conflict')).toBe('user_id,measured_on');
    expect(requests[0].prefer).toContain('resolution=merge-duplicates');
  });

  it('reports backend errors', async () => {
    setup(() => ({ status: 403, body: { message: 'permission denied', code: '42501' } }));
    await expect(TestBed.inject(SupabaseWeightRepository).list()).rejects.toThrow(
      'permission denied',
    );
  });

  it('deletes only the requested entry', async () => {
    const requests = setup(() => ({ status: 204 }));
    await TestBed.inject(SupabaseWeightRepository).remove('w1');
    expect(requests[0].method).toBe('DELETE');
    expect(requests[0].query.get('id')).toBe('eq.w1');
  });
});

describe('SupabaseCheckInRepository', () => {
  const photo = new Blob(['photo'], { type: 'image/jpeg' });

  it('returns check-ins with a signed photo url', async () => {
    setup(({ path }) =>
      path.startsWith('/storage')
        ? {
            body: [
              {
                path: 'user-1/a.jpg',
                signedURL: '/object/sign/progress-photos/user-1/a.jpg?token=t',
                error: null,
              },
            ],
          }
        : {
            body: [
              { id: 'c1', taken_on: '2027-01-04', note: 'Day one', photo_path: 'user-1/a.jpg' },
            ],
          },
    );
    const [checkIn] = await TestBed.inject(SupabaseCheckInRepository).list();
    expect(checkIn).toMatchObject({
      id: 'c1',
      takenOn: '2027-01-04',
      note: 'Day one',
      photoPath: 'user-1/a.jpg',
    });
    expect(checkIn.photoUrl).toContain('token=t');
  });

  it('does not ask for signed urls without check-ins', async () => {
    const requests = setup(() => ({ body: [] }));
    expect(await TestBed.inject(SupabaseCheckInRepository).list()).toEqual([]);
    expect(requests.length).toBe(1);
  });

  it('uploads the photo to the folder of the signed-in user', async () => {
    const requests = setup(({ path }) =>
      path.startsWith('/storage') ? { body: { Key: 'k', Id: 'i' } } : { status: 201 },
    );
    await TestBed.inject(SupabaseCheckInRepository).create({
      takenOn: '2027-01-04',
      note: 'Day one',
      photo,
    });
    const row = requests[1].body as Record<string, string>;
    expect(requests[0].path).toBe(`/storage/v1/object/progress-photos/${row['photo_path']}`);
    expect(row['photo_path']).toMatch(/^user-1\/.+\.jpg$/);
    expect(row).toMatchObject({ taken_on: '2027-01-04', note: 'Day one' });
  });

  it('removes the uploaded photo when the check-in cannot be stored', async () => {
    const requests = setup(({ path, method }) => {
      if (path.startsWith('/storage'))
        return { body: method === 'DELETE' ? [] : { Key: 'k', Id: 'i' } };
      return method === 'POST'
        ? { status: 400, body: { message: 'invalid check-in' } }
        : { body: [] };
    });
    await expect(
      TestBed.inject(SupabaseCheckInRepository).create({ takenOn: '2027-01-04', note: '', photo }),
    ).rejects.toThrow('invalid check-in');
    const uploaded = requests[0].path.replace('/storage/v1/object/progress-photos/', '');
    expect(requests.at(-1)).toMatchObject({ method: 'DELETE', body: { prefixes: [uploaded] } });
  });

  it('keeps the photo when the check-in was stored but the response was lost', async () => {
    const requests = setup(({ path, method }) => {
      if (path.startsWith('/storage')) return { body: { Key: 'k', Id: 'i' } };
      return method === 'POST'
        ? { status: 500, body: { message: 'lost' } }
        : { body: [{ id: 'c1' }] };
    });
    await TestBed.inject(SupabaseCheckInRepository).create({
      takenOn: '2027-01-04',
      note: '',
      photo,
    });
    expect(requests.some(({ method }) => method === 'DELETE')).toBe(false);
  });

  it('keeps the photo when it cannot confirm whether the check-in was stored', async () => {
    const requests = setup(({ path }) =>
      path.startsWith('/storage')
        ? { body: { Key: 'k', Id: 'i' } }
        : { status: 500, body: { message: 'offline' } },
    );
    await expect(
      TestBed.inject(SupabaseCheckInRepository).create({ takenOn: '2027-01-04', note: '', photo }),
    ).rejects.toThrow('offline');
    expect(requests.some(({ method }) => method === 'DELETE')).toBe(false);
  });
});

describe('SupabaseTrainingSessionRepository', () => {
  it('stores and maps training sessions', async () => {
    const requests = setup(({ method }) =>
      method === 'POST'
        ? { status: 201 }
        : {
            body: [
              { id: 't1', trained_on: '2027-01-05', duration_minutes: 60, feeling: 4, note: 'Jab' },
            ],
          },
    );
    const repository = TestBed.inject(SupabaseTrainingSessionRepository);
    await repository.add({ trainedOn: '2027-01-05', durationMinutes: 60, feeling: 4, note: 'Jab' });
    expect(requests[0].body).toEqual({
      trained_on: '2027-01-05',
      duration_minutes: 60,
      feeling: 4,
      note: 'Jab',
    });
    expect(await repository.list()).toEqual([
      { id: 't1', trainedOn: '2027-01-05', durationMinutes: 60, feeling: 4, note: 'Jab' },
    ]);
  });
});
