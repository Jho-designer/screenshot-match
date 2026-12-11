import {describe, expect, it} from 'vitest';
import {authRedirects, isRecoveryLink} from './auth';

describe('Published-domain account email redirects', () => {
  it('returns confirmation links to the requested published domain', () => {
    expect(authRedirects('https://campmapy.clickprodutonline.com').confirmation).toBe('https://campmapy.clickprodutonline.com');
  });
  it('returns recovery links to the public password-reset page on the requested domain', () => {
    expect(authRedirects('https://campmapy.clickprodutonline.com').recovery).toBe('https://campmapy.clickprodutonline.com/reset-password');
  });
  it('recognizes password recovery but not signup links', () => {
    expect(isRecoveryLink('#access_token=example&type=recovery')).toBe(true);
    expect(isRecoveryLink('#access_token=example&type=signup')).toBe(false);
    expect(isRecoveryLink('')).toBe(false);
  });
});
