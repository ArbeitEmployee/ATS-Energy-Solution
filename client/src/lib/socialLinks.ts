export function normalizeWhatsAppUrl(raw?: string): string {
  const value = (raw || '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  if (/^wa\.me\//i.test(value)) return `https://${value}`;

  const digits = value.replace(/\D/g, '');
  if (!digits) return '';

  // Normalize Bangladesh local numbers (e.g. 01711703541 -> 8801711703541)
  const intlDigits = digits.startsWith('0') ? `88${digits}` : digits;
  return `https://wa.me/${intlDigits}`;
}

export function normalizeSocialUrl(raw?: string): string {
  const value = (raw || '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}
