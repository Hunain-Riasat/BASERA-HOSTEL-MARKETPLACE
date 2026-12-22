import { useState } from 'react';
import useList from '../../hooks/useList';
import { bookingApi } from '../../services/endpoints';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Pagination from '../../components/ui/Pagination';
import Icon from '../../components/ui/Icon';
import { Avatar, EmptyState, ErrorState, Loader, PageHead, StatusPill } from '../../components/ui/Misc';
import { cap, fmtDate, money } from '../../utils/format';

const TABS = ['', 'pending', 'accepted', 'declined', 'cancelled'];

export default function Bookings() {
  const list = useList(bookingApi.list, { status: 'pending' });
  const [confirm, setConfirm] = useState(null);
  return (
    <>
      <PageHead title="Booking requests" subtitle="Accept or decline requests from students." />
      <div className="card">
        <div className="toolbar"><div className="tabs" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={list.filters.status === t} className={`tab ${list.filters.status === t ? 'on' : ''}`} onClick={() => list.setFilter({ status: t })}>{t ? cap(t) : 'All'}</button>)}</div></div>
        {list.loading ? <Loader /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : !list.data.length
          ? <EmptyState icon="cal" title="No requests here" text={list.filters.status === 'pending' ? 'You are all caught up.' : 'Nothing matches this filter.'} />
          : <div className="tablewrap"><table className="t"><thead><tr><th>Student</th><th>Hostel</th><th>Move-in</th><th>Status</th><th className="r">Rent</th><th className="r">Actions</th></tr></thead>
            <tbody>{list.data.map((b) => (
              <tr key={b._id}>
                <td><div className="cell-user"><Avatar name={b.student?.fullName || '?'} /><div><b>{b.student?.fullName || 'Deleted user'}</b><span className="small muted">{b.student?.email}</span></div></div></td>
                <td>{b.hostel?.name || 'Removed hostel'}<div className="small muted">{b.stay}</div></td><td className="num">{fmtDate(b.moveInDate)}</td><td><StatusPill value={b.status} /></td><td className="r num">{money(b.rent)}</td>
                <td><div className="acts">
                  {b.status === 'pending' && <><button className="btn btn-ghost btn-sm" onClick={() => list.act(() => bookingApi.decide(b._id, 'declined'))}>Decline</button><button className="btn btn-primary btn-sm" onClick={() => list.act(() => bookingApi.decide(b._id, 'accepted'))}><Icon name="check" size={14} />Accept</button></>}
                  <button className="icon-btn sm danger" title="Delete" aria-label="Delete booking" onClick={() => setConfirm(b)}><Icon name="trash" size={15} /></button>
                </div></td>
              </tr>))}</tbody></table></div>}
        <Pagination pagination={list.pagination} onPage={list.setPage} />
      </div>
      {confirm && <ConfirmDialog title="Delete this booking?" message={confirm.status === 'accepted' ? 'The bed will be released and become available again.' : 'The record will be permanently removed.'} confirmLabel="Delete booking" onConfirm={() => list.act(() => bookingApi.remove(confirm._id))} onClose={() => setConfirm(null)} />}
    </>
  );
}
