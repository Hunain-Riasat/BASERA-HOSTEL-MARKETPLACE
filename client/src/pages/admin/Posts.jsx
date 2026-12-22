import { useState } from 'react';
import toast from 'react-hot-toast';
import useList from '../../hooks/useList';
import { postApi } from '../../services/endpoints';
import { errorMessage, fieldErrors } from '../../services/api';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Pagination from '../../components/ui/Pagination';
import Icon from '../../components/ui/Icon';
import { EmptyState, ErrorState, Field, Loader, PageHead, SearchBox } from '../../components/ui/Misc';
import { CATEGORIES, cap, fmtDate } from '../../utils/format';

function PostForm({ post, onClose, onSaved }) {
  const edit = !!post;
  const [f, setF] = useState({ title: post?.title || '', body: post?.body || '', category: post?.category || 'announcement' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (f.title.trim().length < 3) v.title = 'Title must be at least 3 characters';
    if (f.body.trim().length < 10) v.body = 'Content must be at least 10 characters';
    setErrs(v); if (Object.keys(v).length) return;
    setBusy(true);
    try { edit ? await postApi.update(post._id, f) : await postApi.create(f); toast.success(edit ? 'Post updated' : 'Post published'); onSaved(); }
    catch (err) { setErrs(fieldErrors(err)); toast.error(errorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <Modal title={edit ? 'Edit post' : 'New post'} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="post-form" disabled={busy}>{busy ? 'Saving…' : edit ? 'Save changes' : 'Publish'}</button></>}>
      <form id="post-form" className="form" onSubmit={submit} noValidate>
        <Field label="Title" error={errs.title}><input className="input" value={f.title} maxLength={120} onChange={(e) => setF({ ...f, title: e.target.value })} autoFocus /></Field>
        <Field label="Category"><select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c} value={c}>{cap(c)}</option>)}</select></Field>
        <Field label="Content" error={errs.body}><textarea className="input" style={{ minHeight: 160 }} value={f.body} maxLength={5000} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
      </form>
    </Modal>
  );
}

export default function Posts() {
  const list = useList(postApi.list, { category: '' });
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [confirm, setConfirm] = useState(null);
  return (
    <>
      <PageHead title="Posts" subtitle="Announcements shown to every student." actions={<button className="btn btn-primary" onClick={() => setForm({})}><Icon name="plus" />New post</button>} />
      <div className="card">
        <div className="toolbar">
          <SearchBox value={list.filters.search} onChange={(v) => list.setFilter({ search: v })} placeholder="Search posts" />
          <select className="input" value={list.filters.category} onChange={(e) => list.setFilter({ category: e.target.value })} aria-label="Category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c} value={c}>{cap(c)}</option>)}</select>
        </div>
        {list.loading ? <Loader /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : !list.data.length
          ? <EmptyState icon="msg" title="No posts found" text="Create your first announcement for students." action={<button className="btn btn-primary btn-sm" onClick={() => setForm({})}>New post</button>} />
          : <div className="tablewrap"><table className="t"><thead><tr><th>Title</th><th>Category</th><th>Author</th><th>Published</th><th className="r">Actions</th></tr></thead>
            <tbody>{list.data.map((p) => (
              <tr key={p._id}><td style={{ maxWidth: 360 }}><b>{p.title}</b><div className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.body}</div></td>
                <td><span className="pill info">{cap(p.category)}</span></td><td>{p.author?.fullName || '—'}</td><td className="num">{fmtDate(p.createdAt)}</td>
                <td><div className="acts">
                  <button className="icon-btn sm" title="View" aria-label={`View ${p.title}`} onClick={() => setView(p)}><Icon name="eye" size={15} /></button>
                  <button className="icon-btn sm" title="Edit" aria-label={`Edit ${p.title}`} onClick={() => setForm({ post: p })}><Icon name="edit" size={15} /></button>
                  <button className="icon-btn sm danger" title="Delete" aria-label={`Delete ${p.title}`} onClick={() => setConfirm(p)}><Icon name="trash" size={15} /></button>
                </div></td></tr>))}</tbody></table></div>}
        <Pagination pagination={list.pagination} onPage={list.setPage} />
      </div>
      {form && <PostForm post={form.post} onClose={() => setForm(null)} onSaved={() => { setForm(null); list.reload(); }} />}
      {view && <Modal title={view.title} onClose={() => setView(null)}><span className="pill info">{cap(view.category)}</span><p style={{ whiteSpace: 'pre-wrap', margin: '12px 0 16px' }}>{view.body}</p><p className="small muted">By {view.author?.fullName} · {fmtDate(view.createdAt)}</p></Modal>}
      {confirm && <ConfirmDialog title="Delete this post?" message={`"${confirm.title}" will be removed for all students.`} confirmLabel="Delete post" onConfirm={() => list.act(() => postApi.remove(confirm._id))} onClose={() => setConfirm(null)} />}
    </>
  );
}
