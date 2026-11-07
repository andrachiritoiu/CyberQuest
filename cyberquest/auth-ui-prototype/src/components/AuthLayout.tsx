import type { ReactNode } from 'react';
import { ArrowUpRight, Fingerprint, Laptop, Radar, Router, Shield, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AuthLayout({ children }: { children: ReactNode }) {
  return <div className="auth-shell">
    <a className="skip-link" href="#main-content">Skip to form</a>
    <header className="site-header">
      <Link to="/login" className="brand" aria-label="CyberQuest home">
        <span className="brand-mark"><Shield strokeWidth={1.7} /></span>
        <span>Cyber<span className="brand-accent">Quest</span><small>SECURITY, MADE HUMAN.</small></span>
      </Link>
      <span className="prototype-label"><span /> LOCAL ACCOUNT WORKSPACE</span>
    </header>
    <div className="auth-grid">
      <section className="welcome" aria-label="About CyberQuest">
        <div className="eyebrow"><span /> SECURE NETWORK WORKSPACE</div>
        <h1>Your network.<br />{' '}Your security.<br />{' '}<span>Your quest.</span></h1>
        <p className="welcome-copy">Discover risks, protect your devices, and build<br className="desktop-break" /> a safer digital world. One small step at a time.</p>
        <div className="network-art" aria-hidden="true">
          <div className="network-grid" />
          <svg className="network-lines" viewBox="0 0 520 240" fill="none">
            <path d="M260 120 82 65M260 120 425 47M260 120 455 181M260 120 112 192" stroke="currentColor" strokeWidth="1" />
            <path d="M82 65 425 47 455 181 112 192Z" stroke="currentColor" strokeDasharray="4 7" opacity=".25" />
            <circle cx="260" cy="120" r="66" stroke="currentColor" opacity=".22" />
            <circle cx="260" cy="120" r="93" stroke="currentColor" opacity=".09" strokeDasharray="3 8" />
          </svg>
          <div className="network-core"><ShieldCheck size={39} strokeWidth={1.4} /></div>
          <span className="network-node node-laptop"><Laptop /><small>WORKSPACE</small></span>
          <span className="network-node node-router"><Router /><small>NETWORK</small></span>
          <span className="network-node node-phone"><Smartphone /><small>DEVICES</small></span>
          <span className="network-node node-print"><Fingerprint /><small>IDENTITY</small></span>
          <span className="art-caption"><span /> CLARITY STARTS WITH VISIBILITY</span>
        </div>
        <ul className="feature-list">
          <li><span className="feature-icon"><Radar size={18} /></span><div><strong>Smart network analysis</strong><span>See what’s connected. Understand what matters.</span></div></li>
          <li><span className="feature-icon purple"><ShieldCheck size={18} /></span><div><strong>Personalized security insights</strong><span>Clear guidance for a more secure everyday.</span></div></li>
          <li><span className="feature-icon"><Sparkles size={18} /></span><div><strong>Interactive security missions</strong><span>Turn small actions into lasting knowledge.</span></div></li>
        </ul>
      </section>
      {children}
    </div>
    <footer className="site-footer"><span>© {new Date().getFullYear()} CyberQuest</span><span>Built for a safer digital world <ArrowUpRight size={13} /></span></footer>
  </div>;
}
