import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../services/api';

// One-shot data loading with loading / error state and a reload function.
export default function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try { setState({ data: await fetcher(), loading: false, error: null }); }
    catch (err) { setState({ data: null, loading: false, error: errorMessage(err) }); }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load, setData: (data) => setState((s) => ({ ...s, data })) };
}
