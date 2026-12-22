import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/endpoints';
import { errorMessage, fieldErrors } from '../services/api';
import { Avatar, Field, PageHead, StatusPill } from '../components/ui/Misc';
import { fmtDate } from '../utils/format';

// Shared by Student and Owner/Admin dashboards: both edit only their own account through /api/auth.
export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({
    fullName: user.fullName, username: user.username, email: user.email,
    phone: user.profile?.phone || '', university: user.profile?.university || '', city: user.profile?.city || '', gender: user.profile?.gender || '', bio: user.profile?.bio || '',
  });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (f.fullName.trim().length < 2) v.fullName = 'Enter your full name';
    if (!/^[a-zA-Z0-9_.]{3,30}$/.test(f.username)) v.username = '3-30 characters: letters, numbers, dot or underscore';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) v.email = 'Enter a valid email address';
    if (f.phone && !/^03\d{9}$/.test(f.phone.replace(/[\s-]/g, ''))) v['profile.phone'] = 'Use the format 03001234567';
    setErrs(v); if (Object.keys(v).length) return;
    setBusy(true);
    try {
      const r = await authApi.updateProfile({ fullName: f.fullName, username: f.username, email: f.email, profile: { phone: f.phone, university: f.university, city: f.city, gender: f.gender, bio: f.bio } });
      setUser((u) => ({ ...u, ...r.data })); toast.success('Profile updated');
    } catch (err) { setErrs(fieldErrors(err)); toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHead title="My profile" subtitle="Keep your details up to date." />
      <div className="two">
        <form className="card pad form" onSubmit={submit} noValidate>
          <h4>Personal information</h4>
          <Field label="Full name" error={errs.fullName}><input className="input" value={f.fullName} onChange={set('fullName')} /></Field>
          <div className="frow">
            <Field label="Username" error={errs.username}><input className="input" value={f.username} onChange={set('username')} /></Field>
            <Field label="Email" error={errs.email}><input className="input" type="email" value={f.email} onChange={set('email')} /></Field>
          </div>
          <div className="frow">
            <Field label="Mobile" error={errs['profile.phone']}><input className="input" value={f.phone} onChange={set('phone')} placeholder="03XX XXXXXXX" /></Field>
            <Field label="Gender" error={errs['profile.gender']}><select className="input" value={f.gender} onChange={set('gender')}><option value="">Prefer not to say</option><option>Male</option><option>Female</option><option>Other</option></select></Field>
          </div>
          <div className="frow">
            <Field label={user.role === 'admin' ? 'Organisation' : 'University'}><input className="input" value={f.university} onChange={set('university')} /></Field>
            <Field label="City"><input className="input" value={f.city} onChange={set('city')} /></Field>
          </div>
          <Field label="About me" error={errs['profile.bio']} hint={`${f.bio.length}/300`}><textarea className="input" maxLength={300} value={f.bio} onChange={set('bio')} /></Field>
          <div><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></div>
        </form>
        <div className="card pad stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <Avatar name={user.fullName} size={72} />
          <div><h3>{user.fullName}</h3><p className="muted">@{user.username}</p></div>
          <div className="row"><StatusPill value={user.role} /><StatusPill value={user.status} /></div>
          <p className="small muted">Member since {fmtDate(user.createdAt)}</p>
        </div>
      </div>
    </>
  );
}

export function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!f.currentPassword) v.currentPassword = 'Enter your current password';
    if (f.newPassword.length < 8 || !/[A-Za-z]/.test(f.newPassword) || !/\d/.test(f.newPassword)) v.newPassword = 'At least 8 characters with a letter and a number';
    if (f.confirm !== f.newPassword) v.confirm = 'Passwords do not match';
    setErrs(v); if (Object.keys(v).length) return;
    setBusy(true);
    try { await authApi.changePassword({ currentPassword: f.currentPassword, newPassword: f.newPassword }); toast.success('Password changed'); setF({ currentPassword: '', newPassword: '', confirm: '' }); }
    catch (err) { setErrs({ currentPassword: err.response?.status === 400 && /current/i.test(errorMessage(err)) ? errorMessage(err) : undefined, ...fieldErrors(err) }); toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHead title="Account settings" subtitle="Security and session." />
      <div className="two">
        <form className="card pad form" onSubmit={submit} noValidate>
          <h4>Change password</h4>
          <Field label="Current password" error={errs.currentPassword}><input className="input" type="password" autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></Field>
          <Field label="New password" error={errs.newPassword} hint="At least 8 characters, with a letter and a number"><input className="input" type="password" autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></Field>
          <Field label="Confirm new password" error={errs.confirm}><input className="input" type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
          <div><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button></div>
        </form>
        <div className="card pad stack">
          <h4>Account</h4>
          <dl className="kv"><dt>Email</dt><dd>{user.email}</dd><dt>Username</dt><dd>@{user.username}</dd><dt>Role</dt><dd><StatusPill value={user.role} /></dd><dt>Last login</dt><dd>{fmtDate(user.lastLogin)}</dd></dl>
          <button className="btn btn-ghost" onClick={async () => { await logout(() => navigate('/', { replace: true })); toast.success('Logged out'); }}>Log out of this device</button>
        </div>
      </div>
    </>
  );
}
