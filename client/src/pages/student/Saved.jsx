import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import { favoriteApi } from '../../services/endpoints';
import HostelCard from '../../components/HostelCard';
import { EmptyState, ErrorState, Loader, PageHead } from '../../components/ui/Misc';

export default function Saved() {
  const { data, loading, error, reload, setData } = useFetch(() => favoriteApi.list().then((r) => r.data), []);
  return (
    <>
      <PageHead title="Saved hostels" subtitle="Your shortlist. Tap the heart to remove a hostel." />
      {loading ? <Loader /> : error ? <ErrorState message={error} onRetry={reload} /> : !data.length
        ? <div className="card"><EmptyState icon="heart" title="Nothing saved yet" text="Tap the heart on any hostel to add it here." action={<Link className="btn btn-primary btn-sm" to="/">Browse hostels</Link>} /></div>
        : <div className="grid g3">{data.map((h) => <HostelCard key={h._id} hostel={h} onToggleSaved={(id, now) => !now && setData(data.filter((x) => x._id !== id))} />)}</div>}
    </>
  );
}
