import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, afterEach, vi } from 'vitest';
import { App } from './App';
import { passwordChecks } from './validation';

// Test-only HTTP mocks. Production authentication always calls the real server.
let mockUser: { id: number; username: string; email: string } | null;
let unavailable: boolean;
beforeEach(() => {
  mockUser = null;
  unavailable = false;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (unavailable) throw new TypeError('network unavailable');
    if (url.endsWith('/session')) return Response.json({ user: mockUser, csrf_token: 'test-only-token' });
    expect(init?.credentials).toBe('same-origin');
    expect((init?.headers as Record<string, string>)['X-CSRF-Token']).toBe('test-only-token');
    expect((init?.headers as Record<string, string>)['X-CyberQuest-Confirm']).toBe('1');
    const body = JSON.parse(String(init?.body));
    if (url.endsWith('/logout')) { mockUser = null; return new Response(null, { status: 204 }); }
    await new Promise(resolve => setTimeout(resolve, 40));
    if (body.password === 'wrong-password') return Response.json({ error_code: 'INVALID_CREDENTIALS', message_en: 'Invalid email or password.' }, { status: 401 });
    mockUser = { id: 42, username: body.username ?? 'test-user', email: body.email };
    return Response.json({ user: mockUser, csrf_token: 'test-only-token' });
  }));
});
afterEach(() => vi.unstubAllGlobals());
function page(route = '/login') { return render(<MemoryRouter initialEntries={[route]}><App /></MemoryRouter>); }

test('login validates input and password toggle preserves input', async () => {
  const user = userEvent.setup(); page();
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
  await user.type(screen.getByLabelText('Email address'), 'person@example.com');
  await user.type(screen.getByLabelText('Password', { exact: true }), 'A local password');
  await user.click(screen.getByRole('button', { name: 'Show password' }));
  expect(screen.getByLabelText('Password', { exact: true })).toHaveAttribute('type', 'text');
  await user.click(screen.getByRole('button', { name: 'Hide password' }));
  expect(screen.getByLabelText('Password', { exact: true })).toHaveAttribute('type', 'password');
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
});

test('successful server login opens real account and logout returns to login', async () => {
  const user = userEvent.setup(); page();
  await user.type(screen.getByLabelText('Email address'), 'person@example.com');
  await user.type(screen.getByLabelText('Password', { exact: true }), 'Test-Password2026!');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.getByRole('button', { name: /Please wait/ })).toBeDisabled();
  expect(await screen.findByRole('heading', { name: 'Welcome, test-user' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Sign out' }));
  expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeVisible();
  expect(screen.getByLabelText('Password', { exact: true })).toHaveValue('');
});

test('invalid email feedback is accessible', async () => {
  const user = userEvent.setup(); page();
  await user.type(screen.getByLabelText('Email address'), 'invalid'); await user.tab();
  expect(screen.getByText('Enter a valid email address.')).toBeVisible();
  expect(screen.getByLabelText('Email address')).toHaveAttribute('aria-invalid', 'true');
});

test('navigation clears passwords', async () => {
  const user = userEvent.setup(); page();
  await user.type(screen.getByLabelText('Password', { exact: true }), 'private-test');
  await user.click(screen.getByRole('link', { name: /Create an account/ }));
  expect(screen.getByRole('heading', { name: 'Start your quest' })).toBeVisible();
  expect(screen.getByLabelText('Password', { exact: true })).toHaveValue('');
  await user.click(screen.getByRole('link', { name: /Sign in/ }));
  expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('register requires strong matching passwords and uses server response', async () => {
  const user = userEvent.setup(); page('/register');
  const submit = screen.getByRole('button', { name: 'Create account' });
  await user.type(screen.getByLabelText('Username'), 'quest_user');
  await user.type(screen.getByLabelText('Email address'), 'person@example.com');
  await user.type(screen.getByLabelText('Password', { exact: true }), 'Local-Quest2026!');
  expect(screen.getByText('Strong')).toBeVisible();
  await user.type(screen.getByLabelText('Confirm password', { exact: true }), 'incorrect'); await user.tab();
  expect(screen.getByText('Passwords must match.')).toBeVisible(); expect(submit).toBeDisabled();
  await user.clear(screen.getByLabelText('Confirm password', { exact: true }));
  await user.type(screen.getByLabelText('Confirm password', { exact: true }), 'Local-Quest2026!');
  await user.click(submit);
  expect(await screen.findByRole('heading', { name: 'Welcome, quest_user' })).toBeVisible();
});

test('invalid credentials do not create an authenticated UI', async () => {
  const user = userEvent.setup(); page();
  await user.type(screen.getByLabelText('Email address'), 'person@example.com');
  await user.type(screen.getByLabelText('Password', { exact: true }), 'wrong-password');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('Invalid email or password.')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
});

test('network failure is visible and does not simulate success', async () => {
  const user = userEvent.setup(); page(); unavailable = true;
  await user.type(screen.getByLabelText('Email address'), 'person@example.com');
  await user.type(screen.getByLabelText('Password', { exact: true }), 'Test-Password2026!');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('Cannot reach the authentication server. Please try again.')).toBeVisible();
});

test('session discovery restores an existing login; safe route defaults work', async () => {
  mockUser = { id: 42, username: 'restored', email: 'test@example.com' };
  page('/login');
  expect(await screen.findByRole('heading', { name: 'Welcome, restored' })).toBeVisible();
  expect(passwordChecks('Local-Quest2026!').every(check => check.met)).toBe(true);
  await waitFor(() => expect(document.title).toContain('CyberQuest'));
});
