import { LogOut, ShieldCheck } from 'lucide-react';
import { AuthCard } from '../components/AuthCard';
import { BackendNotice } from '../components/FormElements';
import { usePrototypeSubmission } from '../components/usePrototypeSubmission';
import { useAuth } from '../auth/AuthContext';

/** Real session summary, not a simulated dashboard. */
export function AccountPage() {
  const auth = useAuth();
  const submission = usePrototypeSubmission();
  return <AuthCard title={`Welcome, ${auth.user?.username}`} subtitle="You are signed in to your local CyberQuest account."
    footer="Your account is stored locally. Network analysis integration is a separate step.">
    <div className="account-summary"><ShieldCheck size={28} /><p>Session active</p><strong>{auth.user?.email}</strong></div>
    <button className="primary-button" disabled={submission.busy} onClick={() => void submission.submit(auth.logout)}>
      <LogOut size={17} />{submission.busy ? 'Signing out…' : 'Sign out'}
    </button>
    <BackendNotice error={submission.error} />
  </AuthCard>;
}
