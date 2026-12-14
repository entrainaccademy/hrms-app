import { useCallback, useEffect, useState } from 'react';

// UI-only: pretend data takes `ms` to load so loading states can be previewed.
export default function useSimulatedLoad(ms = 700) {
  const [loading, setLoading] = useState(true);
  const [run, setRun] = useState(0);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [ms, run]);
  const reload = useCallback(() => setRun((r) => r + 1), []);
  return [loading, reload];
}
