import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import { adminApi } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { Avatar, EmptyState, ErrorState, Loader, PageHead, StatCard } from '../../components/ui/Misc';
import { fmtDate, timeAgo } from '../../utils/format';

export default function AdminOverview() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => adminApi.dashboard().then((r) => r.data), []);
  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const { totals: t, recentRegistrations, recentActivities, registrationsByDay, bookingsByStatus: bs } = data;
  const max = Math.max(1, ...registrationsByDay.map((d) => d.count));

  return (
    <>
      <PageHead title={`Welcome back, ${user.fullName.split(' ')[0]}`} subtitle="Here is how Basera is doing today." actions={t.pendingBookings > 0 && <Link className="btn btn-primary" to="/admin/bookings">{t.pendingBookings} request{t.pendingBookings > 1 ? 's' : ''} awaiting reply</Link>} />
      <div className="grid g4">
        <StatCard icon="users" label="Registered students" value={t.students} />
        <StatCard icon="key" label="Total users" value={t.users} hint={`${t.admins} admin${t.admins === 1 ? '' : 's'}`} />
        <StatCard icon="msg" label="Total posts" value={t.posts} />
        <StatCard icon="bldg" label="Hostels listed" value={t.hostels} hint={`${t.freeBeds} beds free`} />
      </div>
      <div className="grid g2">
        <StatCard icon="cal" label="All booking requests" value={t.bookings} hint={`${bs.accepted || 0} accepted · ${bs.declined || 0} declined · ${bs.cancelled || 0} cancelled · ${bs.pending || 0} pending`} />
        <StatCard icon="bell" label="Awaiting your reply" value={t.pendingBookings} tone="warn" />
      </div>
      <div className="two">
        <div className="card">
          <div className="card-head"><h4>New registrations (sign-ups) · last 7 days</h4></div>
          <div className="bars" role="img" aria-label="Registrations per day for the last 7 days">
            {registrationsByDay.map((d) => (
              <div key={d.date}><b>{d.count}</b><i style={{ height: `${(d.count / max) * 100}%` }} /><small>{new Date(d.date + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short' })}</small></div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h4>Recent registrations</h4><Link to="/admin/students" className="small" style={{ color: 'var(--accent)', fontWeight: 700 }}>All students</Link></div>
          {recentRegistrations.length ? recentRegistrations.map((u) => (
            <div className="list-row" key={u._id}><Avatar name={u.fullName} /><div className="grow"><b>{u.fullName}</b><div className="small muted">{u.email}</div></div><span className="small muted">{fmtDate(u.createdAt)}</span></div>
          )) : <EmptyState icon="users" title="No registrations yet" />}
        </div>
      </div>
      <div className="card">
        <div className="card-head"><h4>Recent activity</h4></div>
        {recentActivities.length ? recentActivities.map((a) => (
          <div className="list-row" key={a._id}><Avatar name={a.actor?.fullName || '?'} size={30} /><span className="grow">{a.message}</span><span className="small muted">{timeAgo(a.createdAt)}</span></div>
        )) : <EmptyState icon="clip" title="No activity yet" />}
      </div>
    </>
  );
}
