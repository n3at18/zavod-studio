import { describe, expect, it } from 'vitest';
import { zavodStudioIdentity } from './app-identity';

describe('zavodStudioIdentity', () => {
  it('uses the Zavod name and a unique application identifier', () => {
    expect(zavodStudioIdentity.name).toBe('Zavod Studio');
    expect(zavodStudioIdentity.appId).toBe('com.zavod.carousel-studio');
  });
});
