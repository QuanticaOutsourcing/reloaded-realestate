export interface ResolvedBranding {
  primaryColor: string;
  accentColor: string;
  logoUrl: string | null;
  watermark: boolean;
}

const DEFAULT_PRIMARY = '#0a0a0a';
const DEFAULT_ACCENT = '#ffffff';

export function resolveBranding(
  tenantBrand: Record<string, unknown>,
  tourBrand: Record<string, unknown>,
): ResolvedBranding {
  // Per-tour branding overrides per-tenant defaults.
  return {
    primaryColor:
      pickColor(tourBrand.primaryColor) ??
      pickColor(tenantBrand.primaryColor) ??
      DEFAULT_PRIMARY,
    accentColor:
      pickColor(tourBrand.accentColor) ??
      pickColor(tenantBrand.accentColor) ??
      DEFAULT_ACCENT,
    logoUrl: pickString(tourBrand.logoUrl) ?? pickString(tenantBrand.logoUrl) ?? null,
    watermark:
      pickBool(tourBrand.watermark) ?? pickBool(tenantBrand.watermark) ?? true,
  };
}

function pickColor(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  return /^#[0-9a-fA-F]{6}$/.test(v) ? v : null;
}
function pickString(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}
function pickBool(v: unknown): boolean | null {
  return typeof v === 'boolean' ? v : null;
}
