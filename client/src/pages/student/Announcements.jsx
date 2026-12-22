import { useState } from 'react';
import useList from '../../hooks/useList';
import { postApi } from '../../services/endpoints';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import { EmptyState, ErrorState, Loader, PageHead, SearchBox } from '../../components/ui/Misc';
import { CATEGORIES, cap, fmtDate } from '../../utils/format';

export default function Announcements() {
  const list = useList(postApi.list, { category: '' });
  const [open, setOpen] = useState(null);
  return (
    <>
      <PageHead title="Announcements" subtitle="News and notices from hostel owners." />
      <div className="card">
        <div className="toolbar">
          <SearchBox value={list.filters.search} onChange={(v) => list.setFilter({ search: v })} placeholder="Search announcements" />
          <select className="input" value={list.filters.category} onChange={(e) => list.setFilter({ category: e.target.value })} aria-label="Category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c} value={c}>{cap(c)}</option>)}</select>
        </div>
        {list.loading ? <Loader /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : !list.data.length ? <EmptyState icon="bell" title="No announcements found" text="Try a different search or category." /> : (
          <div className="grid g3" style={{ padding: 20 }}>
            {list.data.map((p) => (
              <article key={p._id} className="card post">
                <span className="cat" style={{ color: 'var(--accent)' }}>{cap(p.category)}</span>
                <h4>{p.title}</h4><p>{p.body}</p>
                <div className="row between small muted"><span>{p.author?.fullName} · {fmtDate(p.createdAt)}</span><button className="btn btn-ghost btn-sm" onClick={() => setOpen(p)}>Read more</button></div>
              </article>
            ))}
          </div>
        )}
        <Pagination pagination={list.pagination} onPage={list.setPage} />
      </div>
      {open && <Modal title={open.title} onClose={() => setOpen(null)}><span className="cat" style={{ color: 'var(--accent)' }}>{cap(open.category)}</span><p style={{ whiteSpace: 'pre-wrap', margin: '10px 0 16px' }}>{open.body}</p><p className="small muted">Posted by {open.author?.fullName} on {fmtDate(open.createdAt)}</p></Modal>}
    </>
  );
}
