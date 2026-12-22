import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { errorMessage } from '../services/api';
import useDebounce from './useDebounce';

// Server-side list with search, filters and pagination. `fetcher(params)` must return { data, pagination }.
export default function useList(fetcher, initial = {}) {
  const [filters, setFilters] = useState({ page: 1, search: '', ...initial });
  const [state, setState] = useState({ data: [], pagination: { page: 1, pages: 1, total: 0 }, loading: true, error: null, extra: {} });
  const debouncedSearch = useDebounce(filters.search);
  const reqId = useRef(0);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const { search, ...rest } = filters;
      const params = Object.fromEntries(Object.entries({ ...rest, search: debouncedSearch }).filter(([, v]) => v !== '' && v != null));
      const res = await fetcher(params);
      if (id === reqId.current) setState({ data: res.data, pagination: res.pagination || { page: 1, pages: 1, total: res.data.length }, loading: false, error: null, extra: res });
    } catch (err) {
      if (id === reqId.current) { setState((s) => ({ ...s, loading: false, error: errorMessage(err) })); }
    }
  }, [JSON.stringify({ ...filters, search: undefined }), debouncedSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  // Any filter change except page goes back to page 1.
  const setFilter = (patch) => setFilters((f) => ({ ...f, page: 1, ...patch }));
  const setPage = (page) => setFilters((f) => ({ ...f, page }));

  // Runs an action, toasts the result, then reloads (stepping back a page if the last row was deleted).
  const act = async (fn, okMsg) => {
    try {
      const res = await fn();
      toast.success(okMsg || res?.message || 'Done');
      if (state.data.length === 1 && filters.page > 1) setPage(filters.page - 1); else await load();
      return res;
    } catch (err) { toast.error(errorMessage(err)); return null; }
  };

  return { ...state, filters, setFilter, setPage, reload: load, act };
}
