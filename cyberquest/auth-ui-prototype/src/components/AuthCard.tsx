import type { ReactNode } from 'react';
import { LockKeyhole, ShieldCheck } from 'lucide-react';

export function AuthCard({ title, subtitle, children, footer }: {
  title: string; subtitle: string; children: ReactNode; footer: ReactNode;
}) {
  return <div className="form-stack">
    <section className="auth-card" aria-labelledby="form-heading">
      <div className="card-topline"><span className="card-emblem"><ShieldCheck size={25} strokeWidth={1.5} /></span><span className="card-kicker">YOUR NEXT CHAPTER</span></div>
      <h2 id="form-heading">{title}</h2>
      <p className="card-subtitle">{subtitle}</p>
      {children}
      <div className="card-footer">{footer}</div>
    </section>
    <p className="security-note"><LockKeyhole size={14} /> Passwords are hashed. Session cookies are HttpOnly.</p>
    <div className="integration-note"><span /> Local workspace <span className="note-separator">/</span> SQLite account storage</div>
  </div>;
}
