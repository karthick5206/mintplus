import type { Vendor } from '../api/types';

/** Yummtumm keeps its own hand-made page; every other seller uses the generic store page. */
export function storePath(vendor: Pick<Vendor, 'slug'>): string {
  return vendor.slug === 'yummtumm' ? '/yummtumm' : `/store/${vendor.slug}`;
}

export function whatsappUrl(number: string, text?: string): string {
  const digits = number.replace(/\D/g, '').slice(-10);
  return `https://wa.me/91${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function instagramUrl(handle: string): string {
  return `https://instagram.com/${handle.replace(/^@/, '')}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}
