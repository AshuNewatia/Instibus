import 'server-only';
import pool from './db';

export async function recordTransactionEvent(event: string, details: Record<string, unknown>) {
  try {
    await pool.query('INSERT INTO transit.transaction_log(event,details) VALUES($1,$2)', [event, JSON.stringify(details)]);
  } catch (error) { console.error('Could not record gateway event', event, error); }
}
