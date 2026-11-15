import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

// These tests use mocked database and Razorpay responses.
// They do not connect to PostgreSQL or Razorpay.

async function makeRoute({
  paymentStatus = 'captured',
} = {}) {
  const calls = [];

  const confirmation = {
    booking_id: 10,
    travel_date: '2026-11-16',
    departure_time: '08:00',
    bus_number: 'BUS-1',
    route_from: 'Campus',
    route_to: 'City',
    user_name: 'Test User',
    roll_no: 'TEST1',
  };

  const client = {
    async query(sql, args) {
      calls.push({ sql, args });

      if (
        /SELECT booking_id FROM transit\.payments/.test(sql)
      ) {
        return { rows: [] };
      }

      if (
        /SELECT 1 FROM transit\.bookings/.test(sql)
      ) {
        return { rows: [] };
      }

      if (
        /INSERT INTO transit\.bookings/.test(sql)
      ) {
        return {
          rows: [{ booking_id: 10 }],
        };
      }

      if (
        /SELECT b\.booking_id, to_char/.test(sql)
      ) {
        return {
          rows: [confirmation],
        };
      }

      return {
        rows: [],
        rowCount: 1,
      };
    },

    release() {},
  };

  const pool = {
    async connect() {
      return client;
    },
  };

  const payment = {
    id: 'pay_test',
    order_id: 'order_test',
    status: paymentStatus,
    amount: 3000,
    currency: 'INR',
    amount_refunded: 0,
  };

  const gateway = {
    verifySignature: () => true,

    fetchOrder: async () => ({
      id: 'order_test',
      amount: 3000,
      currency: 'INR',

      notes: {
        user_id: '1',
        schedule_id: '101',
        travel_date: '2026-11-16',
      },
    }),

    fetchPayment: async () => payment,

    fetchOrderPayments: async () => ({
      items: [payment],
    }),

    refundPayment: async () => ({}),
  };

  const context = vm.createContext({
    Response,
    Request,
    console,
    Buffer,
    URL,
    process,
  });

  const mocks = {
    '../../../../lib/db': {
      default: pool,
    },

    '../../../../lib/session': {
      getUserId: async () => 1,

      unauthorized: () =>
        new Response('', {
          status: 401,
        }),
    },

    '../../../../lib/razorpay': gateway,

    '../../../../lib/seats': {
      seatState: async () => ({
        canBook: true,
        onWaitlist: false,
        waitlistId: null,
      }),
    },
  };

  const source = await fs.readFile(
    new URL(
      '../app/api/payments/verify/route.js',
      import.meta.url
    ),
    'utf8'
  );

  const routeModule = new vm.SourceTextModule(
    source,
    {
      context,
      identifier: 'verify-route',
    }
  );

  await routeModule.link(async (specifier) => {
    const values = mocks[specifier];

    if (!values) {
      throw new Error(
        'Unexpected import: ' + specifier
      );
    }

    return new vm.SyntheticModule(
      Object.keys(values),

      function () {
        for (const [key, value] of Object.entries(values)) {
          this.setExport(key, value);
        }
      },

      { context }
    );
  });

  await routeModule.evaluate();

  return {
    post: routeModule.namespace.POST,
    calls,
  };
}

function verifyRequest() {
  return new Request(
    'http://localhost/api/payments/verify',
    {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify({
        razorpay_order_id: 'order_test',
        razorpay_payment_id: 'pay_test',
        razorpay_signature: 'signature',
      }),
    }
  );
}

test('captured payment can create a single booking', async () => {
  const { post, calls } = await makeRoute({
    paymentStatus: 'captured',
  });

  const result = await post(verifyRequest());

  assert.equal(result.status, 201);

  const body = await result.json();

  assert.equal(body.booking.seat_count, 1);

  const bookingInserts = calls.filter(
    ({ sql }) =>
      /INSERT INTO transit\.bookings/.test(sql)
  );

  assert.equal(bookingInserts.length, 1);
});

test('an authorized but uncaptured payment must not create a booking', async () => {
  const { post, calls } = await makeRoute({
    paymentStatus: 'authorized',
  });

  const result = await post(verifyRequest());

  assert.notEqual(
    result.status,
    201,
    'The server must verify captured status before issuing a ticket.'
  );

  const bookingInserts = calls.filter(
    ({ sql }) =>
      /INSERT INTO transit\.bookings/.test(sql)
  );

  assert.equal(bookingInserts.length, 0);
});

test('payment migration defines the order ID column used by the verification route', async () => {
  const sql = await fs.readFile(
    new URL(
      '../database/payment-gateway.sql',
      import.meta.url
    ),
    'utf8'
  );

  assert.match(
    sql,

    /ALTER\s+TABLE\s+transit\.payments\s+ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+razorpay_order_id\b/i,

    'The verify route queries transit.payments.razorpay_order_id, but the provided migration does not create it.'
  );
});