import { useState } from 'react';

export function usePrototypeSubmission() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try { await action(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Authentication failed. Please try again.'); }
    finally { setBusy(false); }
  }
  return { busy, error, submit };
}
