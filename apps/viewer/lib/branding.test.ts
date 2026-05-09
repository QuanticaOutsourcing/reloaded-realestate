import { describe, expect, it } from 'vitest';

import { resolveBranding } from './branding';

describe('resolveBranding', () => {
  it('returns sane defaults when both objects are empty', () => {
    const r = resolveBranding({}, {});
    expect(r.primaryColor).toBe('#0a0a0a');
    expect(r.accentColor).toBe('#ffffff');
    expect(r.logoUrl).toBeNull();
    expect(r.watermark).toBe(true);
  });

  it('per-tour overrides per-tenant', () => {
    const tenant = { primaryColor: '#111111', logoUrl: 'https://t.test/logo.png' };
    const tour = { primaryColor: '#ff0000' };
    const r = resolveBranding(tenant, tour);
    expect(r.primaryColor).toBe('#ff0000');
    expect(r.logoUrl).toBe('https://t.test/logo.png');
  });

  it('rejects invalid hex colors and falls back', () => {
    const r = resolveBranding({ primaryColor: 'red' }, { primaryColor: 'not-hex' });
    expect(r.primaryColor).toBe('#0a0a0a');
  });

  it('false watermark is preserved (not coerced to default true)', () => {
    const r = resolveBranding({ watermark: false }, {});
    expect(r.watermark).toBe(false);
  });
});
