export function sanitizeSafeUrl(raw: unknown): string | null {
  const value = String(raw ?? '').trim();
  if (!value) return null;
  // Reject control characters or embedded whitespace tricks before parsing.
  if (/[\u0000-\u001F\u007F]/.test(value)) return null;
  if (value.startsWith('/')) {
    return value.startsWith('//') || value.startsWith('/\\') ? null : value;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeEmail(raw: unknown): string | null {
  const value = String(raw ?? '').trim();
  if (!value || value.length > 254) return null;
  if (/[\u0000-\u001F\u007F\s]/.test(value)) return null;
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)) return null;
  return value;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(raw: unknown): boolean {
  return UUID_RE.test(String(raw ?? '').trim());
}
