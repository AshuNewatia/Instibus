import { adminSections } from './resources';
import type { AdminResource } from '@/types/admin';

export class AdminError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export function recordId(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 2147483647)
    throw new AdminError('Choose a valid record ID.');
  return value;
}
export function objectBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new AdminError('Send a JSON object.');
  return value as Record<string, unknown>;
}
export function validateFields(resource: AdminResource, input: unknown): Record<string, string | number> {
  const definition = adminSections[resource].fields;
  if (!definition) throw new AdminError('This section is read-only.', 405);
  const data = objectBody(input);
  if (Object.keys(data).some(key => !Object.hasOwn(definition, key))) throw new AdminError('Unexpected input field.');
  const output: Record<string, string | number> = {};
  for (const [key, field] of Object.entries(definition)) {
    const value = data[key];
    if (field.type === 'number') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < (field.min ?? 0) || value > (field.max ?? 2147483647) ||
          (field.step ? Math.abs(value * 100 - Math.round(value * 100)) > 0.00001 : !Number.isInteger(value)))
        throw new AdminError('Invalid ' + field.label.toLowerCase() + '.');
      output[key] = value;
    } else if (field.type === 'time') {
      if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value)) throw new AdminError('Invalid departure time.');
      output[key] = value.length === 5 ? value + ':00' : value;
    } else if (field.type === 'select') {
      if (typeof value !== 'string' || !field.options?.includes(value)) throw new AdminError('Choose a valid ' + field.label.toLowerCase() + '.');
      output[key] = value;
    } else {
      if (typeof value !== 'string' || !value.trim() || value.trim().length > (field.maxLength ?? 100)) throw new AdminError('Invalid ' + field.label.toLowerCase() + '.');
      output[key] = value.trim();
    }
  }
  return output;
}

export async function readAdminWrite(request: Request): Promise<Record<string, unknown>> {
  const origin = new URL(process.env.APP_URL || request.url).origin;
  if (request.headers.get('origin') !== origin) throw new AdminError('Request origin rejected.', 403);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) throw new AdminError('Send JSON.', 415);
  if (!request.body) throw new AdminError('A request body is required.');
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let raw = '';
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 16384) { await reader.cancel(); throw new AdminError('Request too large.', 413); }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } finally { reader.releaseLock(); }
  let data: unknown;
  try { data = JSON.parse(raw); } catch { throw new AdminError('Invalid JSON.'); }
  return objectBody(data);
}
