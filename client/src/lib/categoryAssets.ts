const LEGACY_PLACEHOLDER_FRAGMENT = 'WhatsApp-Image-2026-02-28-at-18.43.19.jpeg';

export const DEFAULT_CATEGORY_BANNER = '/images/services-solar-bg-hd.jpg';

export function getCategoryDefaultImage(nameOrSlug?: string): string {
  const key = (nameOrSlug || '').toLowerCase();

  if (key.includes('solar')) {
    return '/images/categories/solar-solutions.jpg';
  }
  if (key.includes('cable') || key.includes('wire')) {
    return '/images/categories/cables.jpg';
  }
  if (key.includes('fan')) {
    return '/images/categories/fans.jpg';
  }
  if (key.includes('power') || key.includes('ups') || key.includes('battery') || key.includes('inverter')) {
    return '/images/categories/power-solutions.jpg';
  }
  return '/images/categories/electrical-lights.jpg';
}

export function resolveCategoryImage(
  cat?: { image?: string; name?: string; slug?: string } | null
): string {
  const raw = (cat?.image || '').trim();
  if (raw && !raw.includes(LEGACY_PLACEHOLDER_FRAGMENT)) {
    return raw;
  }
  return getCategoryDefaultImage(cat?.slug || cat?.name);
}
