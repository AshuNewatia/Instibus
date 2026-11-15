import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTripDate } from '../lib/travel-date.js';

const createClient = (available = true) => {
  const calls = [];

  return {
    calls,

    async query(sql, params) {
      calls.push({ sql, params });

      return {
        rows: available ? [{}] : [],
      };
    },
  };
};

test('accepts a real date when the database confirms the trip', async () => {
  const client = createClient();

  const result = await validateTripDate(
    client,
    101,
    '2026-11-16'
  );

  assert.equal(result, true);
  assert.deepEqual(client.calls[0].params, [
    101,
    '2026-11-16',
  ]);
});

test('rejects invalid or impossible dates before querying the database', async () => {
  const client = createClient();

  const invalidDates = [
    null,
    '',
    '16-11-2026',
    '2026-02-30',
    '2026-13-01',
  ];

  for (const value of invalidDates) {
    const result = await validateTripDate(
      client,
      101,
      value
    );

    assert.equal(result, false);
  }

  assert.equal(client.calls.length, 0);
});

test('rejects a trip date not available in the database', async () => {
  const client = createClient(false);

  const result = await validateTripDate(
    client,
    101,
    '2026-11-16'
  );

  assert.equal(result, false);
});