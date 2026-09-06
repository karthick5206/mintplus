import { createHmac, timingSafeEqual } from 'node:crypto';

const DEFAULT_TTL_MS = 30 * 60 * 1000;

/** Short-lived, stateless token gating the public invoice-view URL -- no session/cookie needed. */
export function signInvoiceToken(orderId: string, secret: string, ttlMs = DEFAULT_TTL_MS): string {
  const expires = Date.now() + ttlMs;
  const payload = `${orderId}.${expires}`;
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return Buffer.from(`${payload}.${signature}`, 'utf8').toString('base64url');
}

export function verifyInvoiceToken(token: string, orderId: string, secret: string): boolean {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const parts = decoded.split('.');
    if (parts.length !== 3) return false;
    const [id, expiresRaw, signature] = parts;
    if (id !== orderId) return false;

    const expires = Number(expiresRaw);
    if (!Number.isFinite(expires) || Date.now() > expires) return false;

    const expectedSignature = createHmac('sha256', secret).update(`${id}.${expiresRaw}`).digest('base64url');
    const provided = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);
    if (provided.length !== expected.length) return false;
    return timingSafeEqual(provided, expected);
  } catch {
    return false;
  }
}
