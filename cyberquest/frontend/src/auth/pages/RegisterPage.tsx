import { useState } from 'react';
import { Building2, Check, Circle, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthCard } from '../components/AuthCard';
import { PasswordInput } from '../components/PasswordInput';
import { BackendNotice, SubmitButton, TextField } from '../components/FormElements';
import { useAuthSubmission } from '../components/useAuthSubmission';
import { passwordChecks, validEmail, validUsername } from '../validation';
import { useAuth } from '../AuthContext';

export function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [accountType, setAccountType] = useState<"family" | "enterprise" | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const submission = useAuthSubmission();
  const auth = useAuth();
  const checks = passwordChecks(password);
  const score = checks.filter(check => check.met).length;
  const valid = accountType !== null && validUsername(username) && validEmail(email) && score === 4 && confirm === password;
  const touch = (name: string) => () => setTouched(t => ({ ...t, [name]: true }));
  return <AuthCard title="Start your quest" subtitle="A safer digital world starts with you."
    footer={<>Already part of CyberQuest? <Link to="/login">Sign in <span aria-hidden="true">↗</span></Link></>}>
    <form noValidate onSubmit={e => { e.preventDefault(); if (valid && accountType) void submission.submit(async () => {
      await auth.register(username, email, password, accountType); setPassword(''); setConfirm('');
    }); }} aria-busy={submission.busy}>
      <fieldset className="account-type">
        <legend>Account type</legend>
        <p className="account-type-hint">Choose the experience you want for this account.</p>
        <div className="account-type-options">
          <label className={`account-type-card ${accountType === "family" ? "selected" : ""}`}>
            <input type="radio" name="account-type" value="family" checked={accountType === "family"}
              onChange={() => setAccountType("family")} className="account-type-radio" />
            <span className="account-type-icon" aria-hidden="true"><Users size={20} /></span>
            <span className="account-type-copy">
              <strong>Family Account</strong>
              <small>Simple home network guidance, devices and learning.</small>
            </span>
            <span className="account-type-check" aria-hidden="true">{accountType === "family" ? <Check size={15} /> : null}</span>
          </label>
          <label className={`account-type-card ${accountType === "enterprise" ? "selected" : ""}`}>
            <input type="radio" name="account-type" value="enterprise" checked={accountType === "enterprise"}
              onChange={() => setAccountType("enterprise")} className="account-type-radio" />
            <span className="account-type-icon" aria-hidden="true"><Building2 size={20} /></span>
            <span className="account-type-copy">
              <strong>Enterprise Account</strong>
              <small>Technical dashboard, findings, network map and analysis.</small>
            </span>
            <span className="account-type-check" aria-hidden="true">{accountType === "enterprise" ? <Check size={15} /> : null}</span>
          </label>
        </div>
      </fieldset>
      <TextField id="username" label="Username" placeholder="Choose your username" autoComplete="username" value={username} onChange={setUsername} onBlur={touch('username')}
        error={touched.username && !validUsername(username) ? 'Use 3–30 letters, numbers, underscores or hyphens.' : undefined} />
      <TextField id="email" label="Email address" type="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={setEmail} onBlur={touch('email')}
        error={touched.email && !validEmail(email) ? 'Enter a valid email address.' : undefined} />
      <PasswordInput id="password" label="Password" value={password} onChange={setPassword} onBlur={touch('password')} autoComplete="new-password" describedBy="password-guidance"
        error={touched.password && score < 4 ? 'Meet all four requirements below.' : undefined} />
      <div className="password-guidance" id="password-guidance">
        <div className="strength-heading"><span>Password strength</span><strong>{!password ? 'Not entered' : ['Needs work', 'Needs work', 'Getting there', 'Almost there', 'Strong'][score]}</strong></div>
        <div className="strength-bars" aria-hidden="true">{checks.map((_, i) => <span key={i} className={password && i < score ? `filled strength-${score}` : ''} />)}</div>
        <ul>{checks.map(check => <li key={check.label} className={check.met ? 'met' : ''}>{check.met ? <Check size={12} /> : <Circle size={10} />}{check.label}</li>)}</ul>
      </div>
      <PasswordInput id="confirm-password" label="Confirm password" value={confirm} onChange={setConfirm} onBlur={touch('confirm')} autoComplete="new-password"
        error={touched.confirm && (!confirm || confirm !== password) ? 'Passwords must match.' : undefined} />
      <SubmitButton busy={submission.busy} disabled={!valid}>Create account</SubmitButton>
      <BackendNotice error={submission.error} />
    </form>
  </AuthCard>;
}
