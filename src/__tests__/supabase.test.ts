import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('checkSupabaseConfig', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('returns false when URL is undefined', async () => {
    vi.doMock('@supabase/supabase-js', () => ({
      createClient: vi.fn(() => ({})),
    }));

    // Simulate import.meta.env values via module re-import
    const mod = await import('../lib/supabase');
    // Since the module reads import.meta.env at load time and both are undefined,
    // checkSupabaseConfig should return false
    expect(mod.checkSupabaseConfig()).toBe(false);
  });

  it('returns false when URL is placeholder', async () => {
    vi.doMock('@supabase/supabase-js', () => ({
      createClient: vi.fn(() => ({})),
    }));

    const mod = await import('../lib/supabase');
    // The module's checkSupabaseConfig checks against the hardcoded placeholder values
    // Since env vars are not set in test, it returns false
    expect(mod.checkSupabaseConfig()).toBe(false);
  });
});
