import { useState } from 'react';
import useList from '../../hooks/useList';
import { adminApi } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Pagination from '../../components/ui/Pagination';
import Icon from '../../components/ui/Icon';
import { Avatar, EmptyState, ErrorState, Loader, PageHead, SearchBox, StatusPill } from '../../components/ui/Misc';
import { fmtDate } from '../../utils/format';

export default function Users() {
  const { user: me } = useAuth();
  const list = useList(adminApi.users, { role: '', status: '' });
  const [confirm, setConfirm] = useState(null);

  return (
    <>
      <PageHead title="Users & roles" subtitle="Manage every account: roles, status and removal." />
      <div className="card">
        <div className="toolbar">
          <SearchBox value={list.filters.search} onChange={(v) => list.setFilter({ search: v })} placeholder="Search name, email, username" />
          <select className="input" value={list.filters.role} onChange={(e) => list.setFilter({ role: e.target.value })} aria-label="Role"><option value="">All roles</option><option value="student">Students</option><option value="admin">Owner/Admins</option></select>
          <select className="input" value={list.filters.status} onChange={(e) => list.setFilter({ status: e.target.value })} aria-label="Status"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
        </div>
        {list.loading ? <Loader /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : !list.data.length ? <EmptyState icon="users" title="No users found" text="Try changing your search or filters." /> : (
          <div className="tablewrap"><table className="t"><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th className="r">Actions</th></tr></thead>
            <tbody>{list.data.map((u) => {
              const self = u._id === me._id;
              return (
                <tr key={u._id}>
                  <td><div className="cell-user"><Avatar name={u.fullName} /><div><b>{u.fullName}{self && <span className="pill info" style={{ marginLeft: 8 }}>You</span>}</b><span className="small muted">{u.email} · @{u.username}</span></div></div></td>
                  <td><select className="input" style={{ width: 'auto', minHeight: 36, padding: '6px 10px' }} value={u.role} disabled={self} aria-label={`Role for ${u.fullName}`} onChange={(e) => setConfirm({ type: 'role', u, role: e.target.value })}><option value="student">Student</option><option value="admin">Owner/Admin</option></select></td>
                  <td><StatusPill value={u.status} /></td><td className="num">{fmtDate(u.createdAt)}</td>
                  <td><div className="acts">
                    <button className="btn btn-ghost btn-sm" disabled={self} onClick={() => (u.status === 'active' ? setConfirm({ type: 'deactivate', u }) : list.act(() => adminApi.setStatus(u._id, 'active')))}>{u.status === 'active' ? 'Deactivate' : 'Activate'}</button>
                    <button className="icon-btn sm danger" disabled={self} title="Delete" aria-label={`Delete ${u.fullName}`} onClick={() => setConfirm({ type: 'delete', u })}><Icon name="trash" size={15} /></button>
                  </div></td>
                </tr>);
            })}</tbody></table></div>
        )}
        <Pagination pagination={list.pagination} onPage={list.setPage} />
      </div>
      {confirm?.type === 'role' && <ConfirmDialog danger={false} title="Change role?" message={`${confirm.u.fullName} will become ${confirm.role === 'admin' ? 'an Owner/Admin with full administrative access' : 'a student with student-only access'}.`} confirmLabel="Change role" onConfirm={() => list.act(() => adminApi.setRole(confirm.u._id, confirm.role))} onClose={() => setConfirm(null)} />}
      {confirm?.type === 'deactivate' && <ConfirmDialog title="Deactivate this account?" message={`${confirm.u.fullName} will be logged out immediately and blocked from logging in.`} confirmLabel="Deactivate" onConfirm={() => list.act(() => adminApi.setStatus(confirm.u._id, 'inactive'))} onClose={() => setConfirm(null)} />}
      {confirm?.type === 'delete' && <ConfirmDialog title="Delete this user?" message={`${confirm.u.fullName} and their booking requests will be permanently deleted.`} confirmLabel="Delete user" onConfirm={() => list.act(() => adminApi.removeUser(confirm.u._id))} onClose={() => setConfirm(null)} />}
    </>
  );
}
