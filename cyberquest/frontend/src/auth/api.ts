export type AccountType = "family" | "enterprise";
export interface User { id: number; username: string; email: string; account_type: AccountType }
export interface Session { user: User | null; csrf_token: string }
export class AuthError extends Error {
  constructor(message: string, public readonly code: string) { super(message); }
}

async function request<T>(path: string, body?: unknown, token?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${path}`, {
      method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: body === undefined ? {} : {
        'Content-Type': 'application/json', 'X-CyberQuest-Confirm': '1', 'X-CSRF-Token': token ?? '',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new AuthError('Cannot reach the authentication server. Please try again.', 'NETWORK_ERROR');
  }
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new AuthError(error?.message_en ?? 'Authentication service is unavailable. Please try again.', error?.error_code ?? 'SERVER_ERROR');
  }
  if (response.status === 204) return undefined as T;
  const value = await response.json().catch(() => null);
  if (!value || typeof value.csrf_token !== 'string') throw new AuthError('Invalid authentication server response.', 'INVALID_RESPONSE');
  return value as T;
}

export const authApi = {
  session: () => request<Session>('session'),
  login: (email: string, password: string, token: string) => request<Session>('login', { email, password }, token),
  register: (username: string, email: string, password: string, accountType: AccountType, token: string) => request<Session>('register', { username, email, password, account_type: accountType }, token),
  logout: (token: string) => request<void>('logout', {}, token),
};
