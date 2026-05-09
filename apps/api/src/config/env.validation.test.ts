import { describe, expect, it } from 'vitest';

import { configValidationSchema } from './env.validation';

const baseEnv = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
  REDIS_URL: 'redis://localhost:6379',
  BETTER_AUTH_SECRET: 'change-me-to-random-32-bytes-please',
  BETTER_AUTH_URL: 'http://localhost:3000',
  INTERNAL_API_TOKEN: 'change-me-to-random-token-please',
};

describe('configValidationSchema', () => {
  it('accepts a minimal valid env', () => {
    const out = configValidationSchema(baseEnv);
    expect(out.PORT).toBe(4000);
    expect(out.NODE_ENV).toBe('test');
  });

  it('coerces PORT from string', () => {
    const out = configValidationSchema({ ...baseEnv, PORT: '5555' });
    expect(out.PORT).toBe(5555);
  });

  it('rejects an invalid DATABASE_URL', () => {
    expect(() =>
      configValidationSchema({ ...baseEnv, DATABASE_URL: 'not-a-url' }),
    ).toThrow(/Invalid environment variables/);
  });

  it('rejects a too-short BETTER_AUTH_SECRET', () => {
    expect(() =>
      configValidationSchema({ ...baseEnv, BETTER_AUTH_SECRET: 'short' }),
    ).toThrow(/Invalid environment variables/);
  });

  it('rejects a missing INTERNAL_API_TOKEN', () => {
    const env = { ...baseEnv } as Record<string, unknown>;
    delete env.INTERNAL_API_TOKEN;
    expect(() => configValidationSchema(env)).toThrow();
  });
});
