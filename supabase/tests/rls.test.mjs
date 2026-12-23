import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const OWNER = '11111111-1111-4111-8111-111111111111';
const STRANGER = '22222222-2222-4222-8222-222222222222';
const TABLES = ['weight_entries', 'check_ins', 'training_sessions'];
const PERMISSION_DENIED = { code: '42501' };
const CHECK_VIOLATION = { code: '23514' };

let db;

before(async () => {
  db = new PGlite();
  await db.exec(await readFile(new URL('./platform-stub.sql', import.meta.url), 'utf8'));
  const migrations = new URL('../migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).sort()) {
    await db.exec(await readFile(new URL(file, migrations), 'utf8'));
  }
  await db.exec(`insert into auth.users values ('${OWNER}'), ('${STRANGER}')`);
});

after(() => db.close());

beforeEach(async () => {
  await db.exec(`truncate ${TABLES.map((table) => `public.${table}`).join(', ')}, storage.objects`);
});

const run = (role, userId, sql) =>
  db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId]);
    await tx.exec(`set local role ${role}`);
    return tx.query(sql);
  });
const as = (userId, sql) => run('authenticated', userId, sql);

const seedOwner = async () => {
  await as(
    OWNER,
    `insert into weight_entries (measured_on, weight_kg) values ('2027-01-04', 80.5)`,
  );
  await as(
    OWNER,
    `insert into check_ins (taken_on, photo_path) values ('2027-01-04', '${OWNER}/a.jpg')`,
  );
  await as(
    OWNER,
    `insert into training_sessions (trained_on, duration_minutes, feeling) values ('2027-01-04', 60, 4)`,
  );
  await as(
    OWNER,
    `insert into storage.objects (bucket_id, name) values ('progress-photos', '${OWNER}/a.jpg')`,
  );
};

test('the owner reads own rows and photos', async () => {
  await seedOwner();
  for (const table of [...TABLES, 'storage.objects']) {
    assert.equal((await as(OWNER, `select * from ${table}`)).rows.length, 1, table);
  }
});

test('another user cannot read, change or delete the owner data', async () => {
  await seedOwner();
  const changes = {
    weight_entries: 'weight_kg = 90',
    check_ins: `note = 'x'`,
    training_sessions: 'feeling = 1',
  };
  for (const table of TABLES) {
    assert.equal((await as(STRANGER, `select * from ${table}`)).rows.length, 0, table);
    assert.equal(
      (await as(STRANGER, `update ${table} set ${changes[table]}`)).affectedRows,
      0,
      table,
    );
    assert.equal((await as(STRANGER, `delete from ${table}`)).affectedRows, 0, table);
  }
  assert.equal((await as(STRANGER, 'select * from storage.objects')).rows.length, 0);
  assert.equal((await as(STRANGER, 'delete from storage.objects')).affectedRows, 0);
});

test('a user cannot write rows or photos in the name of another user', async () => {
  await assert.rejects(
    as(
      STRANGER,
      `insert into weight_entries (user_id, measured_on, weight_kg) values ('${OWNER}', '2027-01-04', 80)`,
    ),
    PERMISSION_DENIED,
  );
  await assert.rejects(
    as(
      STRANGER,
      `insert into training_sessions (user_id, trained_on, duration_minutes, feeling) values ('${OWNER}', '2027-01-04', 60, 4)`,
    ),
    PERMISSION_DENIED,
  );
  await assert.rejects(
    as(
      STRANGER,
      `insert into check_ins (user_id, taken_on, photo_path) values ('${OWNER}', '2027-01-04', '${OWNER}/b.jpg')`,
    ),
    PERMISSION_DENIED,
  );
  await assert.rejects(
    as(
      STRANGER,
      `insert into check_ins (taken_on, photo_path) values ('2027-01-04', '${OWNER}/b.jpg')`,
    ),
    CHECK_VIOLATION,
  );
  await assert.rejects(
    as(
      STRANGER,
      `insert into storage.objects (bucket_id, name) values ('progress-photos', '${OWNER}/b.jpg')`,
    ),
    PERMISSION_DENIED,
  );
});

test('signed-out visitors have no access', async () => {
  await seedOwner();
  for (const table of TABLES) {
    await assert.rejects(run('anon', '', `select * from ${table}`), PERMISSION_DENIED, table);
  }
  assert.equal((await run('anon', '', 'select * from storage.objects')).rows.length, 0);
});

test('saving the weight twice on one day keeps a single row with the last value', async () => {
  const upsert = (weight) =>
    as(
      OWNER,
      `insert into weight_entries (measured_on, weight_kg) values ('2027-01-04', ${weight})
       on conflict (user_id, measured_on) do update set weight_kg = excluded.weight_kg`,
    );
  await upsert(80.5);
  await upsert(79.8);
  const { rows } = await as(OWNER, 'select weight_kg::float as weight from weight_entries');
  assert.deepEqual(rows, [{ weight: 79.8 }]);
});

test('the photo bucket is private and only accepts JPEG up to 5 MB', async () => {
  const { rows } = await db.query(
    'select public, file_size_limit::int as size, allowed_mime_types as types from storage.buckets',
  );
  assert.deepEqual(rows, [{ public: false, size: 5242880, types: ['image/jpeg'] }]);
});
