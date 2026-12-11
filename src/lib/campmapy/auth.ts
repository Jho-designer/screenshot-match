export const recoveryStorageKey = 'campmapy-password-recovery';

export function authRedirects(origin: string) {
  const base = new URL(origin).origin;
  return { confirmation: base, recovery: `${base}/reset-password` };
}

export function isRecoveryLink(hash: string) {
  return new URLSearchParams(hash.replace(/^#/, '')).get('type') === 'recovery';
}