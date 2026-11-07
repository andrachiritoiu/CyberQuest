import type { ReactNode } from 'react';
import { ArrowRight, Info, LoaderCircle, Mail, UserRound } from 'lucide-react';

export function TextField({ id, label, value, onChange, onBlur, error, type = 'text', placeholder, autoComplete }: {
  id: string; label: string; value: string; onChange: (value: string) => void; onBlur: () => void;
  error?: string; type?: 'text' | 'email'; placeholder: string; autoComplete: string;
}) {
  const Icon = type === 'email' ? Mail : UserRound;
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className={`input-wrap ${error ? 'input-invalid' : ''}`}>
      <Icon className="input-icon" size={17} />
      <input id={id} name={id} type={type} value={value} onChange={e => onChange(e.target.value)} onBlur={onBlur}
        required placeholder={placeholder} autoComplete={autoComplete} maxLength={254} spellCheck={false}
        aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
    </div>
    {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
  </div>;
}

export function SubmitButton({ busy, disabled, children }: { busy: boolean; disabled: boolean; children: ReactNode }) {
  return <button type="submit" className="primary-button" disabled={disabled || busy}>
    {busy ? <><LoaderCircle size={18} className="spinner" /> Please wait…</> : <>{children}<ArrowRight size={18} /></>}
  </button>;
}

export function BackendNotice({ error }: { error: string | null }) {
  return <div role="alert" aria-atomic="true">{error && <div className="backend-notice"><Info size={19} /><p>{error}</p></div>}</div>;
}
