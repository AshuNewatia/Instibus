import crypto from 'crypto';
import { recordTransactionEvent } from './transaction-log';

const API = 'https://api.razorpay.com/v1';

function authHeader() {
  const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret) throw new Error('RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not set');
  return 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64');
}

async function call(path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: authHeader() },
    signal: AbortSignal.timeout(10000),
  });
  const body = await res.json().catch(() => ({}));
  if (options.method === 'POST' && path.endsWith('/refund')) await recordTransactionEvent(
    'gateway.refund',
    { success: res.ok, status_code: res.status, id: body.id, amount: body.amount,
      payment_id: body.payment_id, status: body.status }
  );
  if (!res.ok) throw new Error(`Razorpay ${path} failed: ${body?.error?.description || res.status}`);
  return body;
}

export const razorpayKeyId = () => process.env.RAZORPAY_KEY_ID;

export const createOrder = ({ amountPaise, receipt, notes }) =>
  call('/orders', { method: 'POST', body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt, notes }) });

export const fetchOrder = (orderId) => call(`/orders/${encodeURIComponent(orderId)}`);

// Every payment attempt made against an order ({ items: [{ id, status, ... }] }).
export const fetchOrderPayments = (orderId) => call(`/orders/${encodeURIComponent(orderId)}/payments`);

// Full refund unless amountPaise is given. Used for auto-refunds and cancellations.
export const refundPayment = (paymentId, { amountPaise, notes } = {}) =>
  call(`/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: 'POST',
    body: JSON.stringify({ ...(amountPaise ? { amount: amountPaise } : {}), notes }),
  });

// Checkout returns HMAC_SHA256(order_id + "|" + payment_id, key_secret)
export function verifySignature(orderId, paymentId, signature) {
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
    .update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(String(signature || ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
