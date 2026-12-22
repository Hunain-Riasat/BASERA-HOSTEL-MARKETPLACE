import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import { bookingApi } from '../../services/endpoints';
import { errorMessage } from '../../services/api';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, Loader, PageHead, StatusPill } from '../../components/ui/Misc';
import { fmtDate, money } from '../../utils/format';

export default function MyBookings() {
  const { data, loading, error, reload } = useFetch(() => bookingApi.mine().then((r) => r.data), []);
  const [confirm, setConfirm] = useState(null);

  const cancel = async (b) => {
    try { await bookingApi.cancel(b._id); toast.success('Request cancelled'); } catch (e) { toast.error(errorMessage(e)); }
    reload();
  };

  return (
    <>
      <PageHead title="My bookings" subtitle="Every request you have sent, and its status." actions={<Link className="btn btn-primary" to="/">Find a hostel</Link>} />
      <div className="card">
        {loading ? <Loader /> : error ? <ErrorState message={error} onRetry={reload} /> : !data.length ? <EmptyState icon="cal" title="No bookings yet" text="Send a booking request from any hostel page." action={<Link className="btn btn-primary btn-sm" to="/">Browse hostels</Link>} /> : (
          <div className="tablewrap"><table className="t"><thead><tr><th>Hostel</th><th>Move-in</th><th>Stay</th><th>Status</th><th className="r">Rent</th><th /></tr></thead>
            <tbody>{data.map((b) => (
              <tr key={b._id}>
                <td>{b.hostel ? <Link to={`/hostels/${b.hostel._id}`}><b>{b.hostel.name}</b></Link> : <b>Removed hostel</b>}<div className="small muted">{b.hostel?.area}</div></td>
                <td className="num">{fmtDate(b.moveInDate)}</td><td>{b.stay}</td><td><StatusPill value={b.status} /></td><td className="r num">{money(b.rent)}</td>
                <td className="r">{b.status === 'pending' && <button className="btn btn-ghost btn-sm" onClick={() => setConfirm(b)}>Cancel</button>}</td>
              </tr>))}</tbody></table></div>
        )}
      </div>
      {confirm && <ConfirmDialog title="Cancel this request?" message={`Your request for ${confirm.hostel?.name} will be withdrawn. You can send a new one later.`} confirmLabel="Cancel request" onConfirm={() => cancel(confirm)} onClose={() => setConfirm(null)} />}
    </>
  );
}
