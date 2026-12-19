import { useEffect, useState } from 'react';
import type { FormConfig } from '../types';

/** Fetch a JSON form config. Errors are returned (not thrown inside an effect) so an error boundary/UI can show them. */
export default function useFormData(location: string) {
  const [config, setConfig] = useState<FormConfig | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(location, { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() as Promise<FormConfig>; })
      .then(setConfig)
      .catch((e: Error) => { if (e.name !== 'AbortError') setError(new Error(`Unable to fetch the form resource ${location}: ${e.message}`)); });
    return () => controller.abort();
  }, [location]);

  return { config, error, isLoading: !config && !error };
}
