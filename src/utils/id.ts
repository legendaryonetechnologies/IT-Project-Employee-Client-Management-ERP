/**
 * Generates a UUID v4 using crypto API with fallback.
 */
export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Formats a persistent sequence reference (e.g. prefix="LEO-PRJ", num=1 -> "LEO-PRJ-0001").
 */
export function formatRefNumber(prefix: string, seq: number, pad = 4): string {
  return `${prefix}-${String(seq).padStart(pad, '0')}`;
}
