import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';

export function PasswordInput({ id, label, value, onChange, onBlur, error, describedBy, autoComplete = 'current-password' }: {
  id: string; label: string; value: string; onChange: (value: string) => void; onBlur: () => void;
  error?: string; describedBy?: string; autoComplete?: 'current-password' | 'new-password';
}) {
  const [visible, setVisible] = useState(false);
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className={`input-wrap ${error ? 'input-invalid' : ''}`}>
      <LockKeyhole className="input-icon" size={17} />
      <input id={id} name={id} type={visible ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)}
        onBlur={onBlur} required autoComplete={autoComplete} placeholder="Enter your password" maxLength={256}
        aria-invalid={Boolean(error)} aria-describedby={[describedBy, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined} />
      <button type="button" className="visibility-toggle" onClick={() => setVisible(!visible)}
        aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={visible}>
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
    {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
  </div>;
}
