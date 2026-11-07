import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthCard } from '../components/AuthCard';
import { PasswordInput } from '../components/PasswordInput';
import { BackendNotice, SubmitButton, TextField } from '../components/FormElements';
import { usePrototypeSubmission } from '../components/usePrototypeSubmission';
import { validEmail } from '../validation';
import { useAuth } from '../auth/AuthContext';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const submission = usePrototypeSubmission();
  const auth = useAuth();
  const valid = validEmail(email) && password.length > 0;
  return <AuthCard title="Welcome back" subtitle="Sign in to continue your CyberQuest journey."
    footer={<>New to CyberQuest? <Link to="/register">Create an account <span aria-hidden="true">↗</span></Link></>}>
    <form noValidate onSubmit={e => { e.preventDefault(); if (valid) void submission.submit(async () => { await auth.login(email, password); setPassword(''); }); }} aria-busy={submission.busy}>
      <TextField id="email" label="Email address" type="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={setEmail}
        onBlur={() => setTouched(t => ({ ...t, email: true }))} error={touched.email && !validEmail(email) ? 'Enter a valid email address.' : undefined} />
      <PasswordInput id="password" label="Password" value={password} onChange={setPassword}
        onBlur={() => setTouched(t => ({ ...t, password: true }))} error={touched.password && !password ? 'Enter your password.' : undefined} />
      <p className="form-hint">Sign in to your local CyberQuest account.</p>
      <SubmitButton busy={submission.busy} disabled={!valid}>Sign in</SubmitButton>
      <BackendNotice error={submission.error} />
    </form>
  </AuthCard>;
}
