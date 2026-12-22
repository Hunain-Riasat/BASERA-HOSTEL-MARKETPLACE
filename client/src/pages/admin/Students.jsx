import { useState } from 'react';
import toast from 'react-hot-toast';
import useList from '../../hooks/useList';
import useFetch from '../../hooks/useFetch';
import { adminApi, studentApi } from '../../services/endpoints';
import { errorMessage, fieldErrors } from '../../services/api';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Pagination from '../../components/ui/Pagination';
import Icon from '../../components/ui/Icon';
import { Avatar, EmptyState, ErrorState, Field, Loader, PageHead, SearchBox, StatusPill } from '../../components/ui/Misc';
import { fmtDate, money } from '../../utils/format';

function StudentDetail({ id, onClose }) {
  const { data, loading, error } = useFetch(() => studentApi.get(id).then((r) => r.data), [id]);
  return (
    <Modal title="Student details" onClose={onClose} size="lg">
      {loading ? <Loader /> : error ? <ErrorState message={error} /> : (
        <div className="stack" style={{ gap: 20 }}>
          <div className="row"><Avatar name={data.fullName} size={56} /><div><h3>{data.fullName}</h3><p className="muted">@{data.username}</p></div><StatusPill value={data.status} /></div>
          <dl className="kv">
            <dt>Email</dt><dd>{data.email}</dd><dt>Mobile</dt><dd>{data.profile?.phone || '—'}</dd><dt>University</dt><dd>{data.profile?.university || '—'}</dd>
            <dt>City</dt><dd>{data.profile?.city || '—'}</dd><dt>Gender</dt><dd>{data.profile?.gender || '—'}</dd><dt>About</dt><dd>{data.profile?.bio || '—'}</dd>
            <dt>Joined</dt><dd>{fmtDate(data.createdAt)}</dd><dt>Last login</dt><dd>{fmtDate(data.lastLogin)}</dd>
          </dl>
          <div className="grid g3"><div className="card pad"><b style={{ fontSize: 24 }}>{data.stats.bookings}</b><div className="small muted">Bookings</div></div><div className="card pad"><b style={{ fontSize: 24 }}>{data.stats.accepted}</b><div className="small muted">Accepted</div></div><div className="card pad"><b style={{ fontSize: 24 }}>{data.stats.saved}</b><div className="small muted">Saved hostels</div></div></div>
          {data.recentBookings.length > 0 && <div><h4 style={{ marginBottom: 8 }}>Recent bookings</h4>{data.recentBookings.map((b) => <div className="row between small" key={b._id} style={{ padding: '6px 0', borderTop: '1px solid var(--line)' }}><span>{b.hostel?.name || 'Removed hostel'} · {money(b.rent)}</span><StatusPill value={b.status} /></div>)}</div>}
        </div>
      )}
    </Modal>
  );
}

function StudentForm({ student, onClose, onSaved }) {
  const edit = !!student;
  const [f, setF] = useState({
    fullName: student?.fullName || '', username: student?.username || '', email: student?.email || '', password: '', status: student?.status || 'active',
    phone: student?.profile?.phone || '', university: student?.profile?.university || '', city: student?.profile?.city || '', gender: student?.profile?.gender || '',
  });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (f.fullName.trim().length < 2) v.fullName = 'Enter the full name';
    if (!/^[a-zA-Z0-9_.]{3,30}$/.test(f.username)) v.username = '3-30 characters: letters, numbers, dot or underscore';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) v.email = 'Enter a valid email address';
    if (!edit && (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password))) v.password = 'At least 8 characters with a letter and a number';
    if (f.phone && !/^03\d{9}$/.test(f.phone.replace(/[\s-]/g, ''))) v['profile.phone'] = 'Use the format 03001234567';
    setErrs(v); if (Object.keys(v).length) return;
    setBusy(true);
    const body = { fullName: f.fullName, username: f.username, email: f.email, profile: { phone: f.phone, university: f.university, city: f.city, gender: f.gender } };
    try {
      if (edit) { body.status = f.status; await studentApi.update(student._id, body); toast.success('Student updated'); }
      else { body.password = f.password; await studentApi.create(body); toast.success('Student registered'); }
      onSaved();
    } catch (err) { setErrs(fieldErrors(err)); toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <Modal title={edit ? 'Edit student' : 'Register student'} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="student-form" disabled={busy}>{busy ? 'Saving…' : edit ? 'Save changes' : 'Register student'}</button></>}>
      <form id="student-form" className="form" onSubmit={submit} noValidate>
        <Field label="Full name" error={errs.fullName}><input className="input" value={f.fullName} onChange={set('fullName')} autoFocus /></Field>
        <div className="frow"><Field label="Username" error={errs.username}><input className="input" value={f.username} onChange={set('username')} /></Field><Field label="Email" error={errs.email}><input className="input" type="email" value={f.email} onChange={set('email')} /></Field></div>
        {!edit && <Field label="Temporary password" error={errs.password} hint="The student can change it after logging in"><input className="input" type="text" value={f.password} onChange={set('password')} autoComplete="off" /></Field>}
        <div className="frow"><Field label="Mobile" error={errs['profile.phone']}><input className="input" value={f.phone} onChange={set('phone')} placeholder="03XX XXXXXXX" /></Field><Field label="University"><input className="input" value={f.university} onChange={set('university')} /></Field></div>
        <div className="frow"><Field label="City"><input className="input" value={f.city} onChange={set('city')} /></Field><Field label="Gender"><select className="input" value={f.gender} onChange={set('gender')}><option value="">Not set</option><option>Male</option><option>Female</option><option>Other</option></select></Field></div>
        {edit && <Field label="Account status"><select className="input" value={f.status} onChange={set('status')}><option value="active">Active</option><option value="inactive">Inactive (cannot log in)</option></select></Field>}
      </form>
    </Modal>
  );
}

export default function Students() {
  const list = useList(studentApi.list, { status: '', sort: 'newest' });
  const [view, setView] = useState(null);
  const [form, setForm] = useState(null); // null | { student? }
  const [confirm, setConfirm] = useState(null);

  return (
    <>
      <PageHead title="Students" subtitle="Everyone who registered as a student." actions={<button className="btn btn-primary" onClick={() => setForm({})}><Icon name="plus" />Register student</button>} />
      <div className="card">
        <div className="toolbar">
          <SearchBox value={list.filters.search} onChange={(v) => list.setFilter({ search: v })} placeholder="Search name, email, university" />
          <select className="input" value={list.filters.status} onChange={(e) => list.setFilter({ status: e.target.value })} aria-label="Status"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
          <select className="input" value={list.filters.sort} onChange={(e) => list.setFilter({ sort: e.target.value })} aria-label="Sort"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="name">Name A-Z</option></select>
        </div>
        {list.loading ? <Loader /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : !list.data.length
          ? <EmptyState icon="users" title="No students found" text={list.filters.search || list.filters.status ? 'Try changing your search or filters.' : 'Registered students will appear here.'} />
          : <div className="tablewrap"><table className="t"><thead><tr><th>Student</th><th>University</th><th>Status</th><th>Joined</th><th className="r">Actions</th></tr></thead>
            <tbody>{list.data.map((s) => (
              <tr key={s._id}>
                <td><div className="cell-user"><Avatar name={s.fullName} /><div><b>{s.fullName}</b><span className="small muted">{s.email}</span></div></div></td>
                <td>{s.profile?.university || <span className="muted">—</span>}</td><td><StatusPill value={s.status} /></td><td className="num">{fmtDate(s.createdAt)}</td>
                <td><div className="acts">
                  <button className="icon-btn sm" title="View" aria-label={`View ${s.fullName}`} onClick={() => setView(s._id)}><Icon name="eye" size={15} /></button>
                  <button className="icon-btn sm" title="Edit" aria-label={`Edit ${s.fullName}`} onClick={() => setForm({ student: s })}><Icon name="edit" size={15} /></button>
                  <button className="icon-btn sm" title={s.status === 'active' ? 'Deactivate' : 'Activate'} aria-label={s.status === 'active' ? 'Deactivate' : 'Activate'} onClick={() => (s.status === 'active' ? setConfirm({ type: 'deactivate', s }) : list.act(() => adminApi.setStatus(s._id, 'active')))}><Icon name={s.status === 'active' ? 'ban' : 'check'} size={15} /></button>
                  <button className="icon-btn sm danger" title="Delete" aria-label={`Delete ${s.fullName}`} onClick={() => setConfirm({ type: 'delete', s })}><Icon name="trash" size={15} /></button>
                </div></td>
              </tr>))}</tbody></table></div>}
        <Pagination pagination={list.pagination} onPage={list.setPage} />
      </div>
      {view && <StudentDetail id={view} onClose={() => setView(null)} />}
      {form && <StudentForm student={form.student} onClose={() => setForm(null)} onSaved={() => { setForm(null); list.reload(); }} />}
      {confirm?.type === 'delete' && <ConfirmDialog title="Delete this student?" message={`${confirm.s.fullName} and all of their booking requests will be permanently deleted. This cannot be undone.`} confirmLabel="Delete student" onConfirm={() => list.act(() => studentApi.remove(confirm.s._id))} onClose={() => setConfirm(null)} />}
      {confirm?.type === 'deactivate' && <ConfirmDialog title="Deactivate this account?" message={`${confirm.s.fullName} will be logged out and will not be able to log in until you activate the account again.`} confirmLabel="Deactivate" onConfirm={() => list.act(() => adminApi.setStatus(confirm.s._id, 'inactive'))} onClose={() => setConfirm(null)} />}
    </>
  );
}
