import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import { AuthScreen, RequireAuth } from './AuthRouting';

let authenticated: boolean;
let invalid: boolean;
beforeEach(() => {
  authenticated = false; invalid = false;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/login') || url.endsWith('/register')) {
      expect((init?.headers as Record<string, string>)['X-CSRF-Token']).toBe('test-token');
      if (invalid) return Response.json({ message_en: 'Invalid email or password.' }, { status: 401 });
      authenticated = true;
    }
    if (url.endsWith('/logout')) { authenticated = false; return new Response(null, { status: 204 }); }
    return Response.json({ user: authenticated ? { id: 1, username: 'test-user', email: 'test@example.com', account_type: 'family' } : null, csrf_token: 'test-token' });
  }));
});
afterEach(() => vi.unstubAllGlobals());

function DashboardDestination() {
  const auth = useAuth();
  return <><h1>Dashboard destination</h1><span>{auth.user?.username}</span><button onClick={() => void auth.logout()}>Logout test</button></>;
}
function mount(route = '/dashboard') {
  return render(<MemoryRouter initialEntries={[route]}><AuthProvider><Routes>
    <Route path="/login" element={<AuthScreen />} />
    <Route path="/register" element={<AuthScreen register />} />
    <Route path="/dashboard" element={<RequireAuth><DashboardDestination /></RequireAuth>} />
  </Routes></AuthProvider></MemoryRouter>);
}

test('a direct dashboard visit requires a session', async () => {
  mount();
  expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeVisible();
  expect(screen.queryByText('Dashboard destination')).not.toBeInTheDocument();
});
test('real server response permits dashboard routing and logout removes access', async () => {
  const user = userEvent.setup(); mount('/login');
  await user.type(screen.getByLabelText('Email address'), 'test@example.com');
  await user.type(screen.getByLabelText('Password', { exact: true }), 'Local-Password2026!');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('Dashboard destination')).toBeVisible();
  expect(screen.getByText('test-user')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Logout test' }));
  expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeVisible();
});
test('registration opens the dashboard after server confirmation', async () => {
  const user = userEvent.setup(); mount('/register');
  await user.click(screen.getByRole('radio', { name: /Family Account/ }));
  await user.type(screen.getByLabelText('Username'), 'test_user');
  await user.type(screen.getByLabelText('Email address'), 'test@example.com');
  await user.type(screen.getByLabelText('Password', { exact: true }), 'Local-Password2026!');
  await user.type(screen.getByLabelText('Confirm password', { exact: true }), 'Local-Password2026!');
  await user.click(screen.getByRole('button', { name: 'Create account' }));
  expect(await screen.findByText('Dashboard destination')).toBeVisible();
});
test('server session restores access on a fresh page', async () => {
  authenticated = true; mount('/dashboard');
  expect(await screen.findByText('Dashboard destination')).toBeVisible();
});
test('invalid credentials remain on login with accessible feedback', async () => {
  const user = userEvent.setup(); invalid = true; mount('/login');
  await user.type(screen.getByLabelText('Email address'), 'test@example.com');
  await user.type(screen.getByLabelText('Password', { exact: true }), 'wrong-password');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('Invalid email or password.')).toBeVisible();
  expect(screen.queryByText('Dashboard destination')).not.toBeInTheDocument();
});
