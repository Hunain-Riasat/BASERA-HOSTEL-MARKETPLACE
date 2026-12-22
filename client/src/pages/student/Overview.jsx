import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import { bookingApi, postApi } from '../../services/endpoints';
import { EmptyState, ErrorState, Loader, PageHead, StatCard, StatusPill } from '../../components/ui/Misc';
import { fmtDate, money, cap } from '../../utils/format';

export default function StudentOverview() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(async () => {
    const [b, p] = await Promise.all([bookingApi.mine(), postApi.list({ limit: 3 })]);
    return { bookings: b.data, posts: p.data, totalPosts: p.pagination.total };
  }, []);

  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const { bookings, posts, totalPosts } = data;
  const count = (s) => bookings.filter((b) => b.status === s).length;

  return (
    <>
      <PageHead title={`Welcome back, ${user.fullName.split(' ')[0]}`} subtitle={user.profile?.university ? `${user.profile.university} · Lahore` : 'Here is what is happening with your hostel search.'} actions={<Link className="btn btn-primary" to="/">Find a hostel</Link>} />
      <div className="grid g4">
        <StatCard icon="cal" label="Pending requests" value={count('pending')} tone="warn" />
        <StatCard icon="check" label="Accepted bookings" value={count('accepted')} tone="ok" />
        <StatCard icon="heart" label="Saved hostels" value={user.favorites?.length || 0} />
        <StatCard icon="bell" label="Announcements" value={totalPosts} />
      </div>
      <div className="two">
        <div className="card">
          <div className="card-head"><h4>Latest announcements</h4><Link to="/student/announcements" className="small" style={{ color: 'var(--accent)', fontWeight: 700 }}>View all</Link></div>
          {posts.length ? posts.map((p) => (
            <div className="list-row" key={p._id}><div className="grow"><b>{p.title}</b><div className="small muted">{cap(p.category)} · {fmtDate(p.createdAt)}</div></div></div>
          )) : <EmptyState icon="bell" title="No announcements yet" />}
        </div>
        <div className="card">
          <div className="card-head"><h4>Recent bookings</h4><Link to="/student/bookings" className="small" style={{ color: 'var(--accent)', fontWeight: 700 }}>View all</Link></div>
          {bookings.length ? bookings.slice(0, 4).map((b) => (
            <div className="list-row" key={b._id}><div className="grow"><b>{b.hostel?.name || 'Removed hostel'}</b><div className="small muted">{money(b.rent)} · move-in {fmtDate(b.moveInDate)}</div></div><StatusPill value={b.status} /></div>
          )) : <EmptyState icon="cal" title="No bookings yet" text="Find a hostel and send your first request." action={<Link className="btn btn-primary btn-sm" to="/">Browse hostels</Link>} />}
        </div>
      </div>
    </>
  );
}
