// Prototype-only UX policy. Replace with the agreed backend policy on integration.
export const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
export const validUsername = (value: string) => /^[a-zA-Z0-9_-]{3,30}$/.test(value);
export function passwordChecks(password: string) {
  return [
    { label: 'At least 12 characters', met: password.length >= 12 },
    { label: 'An uppercase and a lowercase letter', met: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: 'A number', met: /[0-9]/.test(password) },
    { label: 'A symbol', met: /[^a-zA-Z0-9\s]/.test(password) },
  ];
}
