import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/endpoints';
import { errorMessage, fieldErrors } from '../services/api';
import { Field } from '../components/ui/Misc';
import Icon from '../components/ui/Icon';
import { homeFor } from '../components/ProtectedRoute';

const EMAIL = /^\S+@\S+\.\S+$/;

function Shell({ title, subtitle, children }) {
  return (
    <div className="auth">
      <aside className="auth-side">
        <Link to="/" className="logo" style={{ color: '#fff' }}>basera<i>.</i></Link>
        <div><h2>Find a hostel you'd send your parents to see.</h2><p>Verified rooms near universities in Lahore, with real rent and honest reviews.</p></div>
        <div className="pts">
          <div><Icon name="shield" />Verified hostels and owners</div><div><Icon name="cal" />Request a bed in two minutes</div><div><Icon name="heart" />Save and compare your favourites</div>
        </div>
      </aside>
      <main className="auth-main"><div className="auth-box"><h2>{title}</h2><p className="muted">{subtitle}</p>{children}</div></main>
    </div>
  );
}

function Password({ label = 'Password', value, onChange, error, autoComplete, hint }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} error={error} hint={hint}>
      <div className="pwwrap">
        <input className="input" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} />
        <button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
      </div>
    </Field>
  );
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [f, setF] = useState({ identifier: '', password: '' });
  const [errs, setErrs] = useState({});
  const [formErr, setFormErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setFormErr('');
    const v = {};
    if (!f.identifier.trim()) v.identifier = 'Enter your email or username';
    if (!f.password) v.password = 'Enter your password';
    setErrs(v); if (Object.keys(v).length) return;
    setBusy(true);
    try {
      const user = await login(f.identifier.trim(), f.password);
      toast.success(`Welcome back, ${user.fullName.split(' ')[0]}`);
      const from = location.state?.from;
      navigate(from && (from === '/' || from.startsWith('/hostels') || from.startsWith(homeFor(user))) ? from : homeFor(user), { replace: true });
    } catch (err) { setFormErr(errorMessage(err)); setErrs(fieldErrors(err)); } finally { setBusy(false); }
  };
  const demo = (id) => setF({ identifier: id, password: 'basera2026' });

  return (
    <Shell title="Log in" subtitle="Welcome back. Log in to manage your bookings or hostels.">
      <form className="form" onSubmit={submit} noValidate>
        {formErr && <div className="formerr" role="alert">{formErr}</div>}
        <Field label="Email or username" error={errs.identifier}><input className="input" value={f.identifier} onChange={(e) => setF({ ...f, identifier: e.target.value })} autoComplete="username" autoFocus /></Field>
        <Password value={f.password} onChange={(v) => setF({ ...f, password: v })} error={errs.password} autoComplete="current-password" />
        <div className="row between"><span /><Link to="/forgot-password" className="small" style={{ color: 'var(--accent)', fontWeight: 700 }}>Forgot password?</Link></div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="small muted" style={{ textAlign: 'center' }}>New to Basera? <Link to="/signup" style={{ color: 'var(--accent)', fontWeight: 700 }}>Create a student account</Link></p>
        <div className="demo"><b>Demo accounts</b> (password basera2026)
          <button type="button" onClick={() => demo('ali@student.pk')}>Use student: ali@student.pk</button>
          <button type="button" onClick={() => demo('admin@basera.pk')}>Use owner/admin: admin@basera.pk</button></div>
      </form>
    </Shell>
  );
}

export function Signup() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ fullName: '', username: '', email: '', phone: '', university: '', password: '', confirm: '' });
  const [errs, setErrs] = useState({});
  const [formErr, setFormErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const validate = () => {
    const v = {};
    if (f.fullName.trim().length < 2) v.fullName = 'Enter your full name';
    if (!/^[a-zA-Z0-9_.]{3,30}$/.test(f.username)) v.username = '3-30 characters: letters, numbers, dot or underscore';
    if (!EMAIL.test(f.email)) v.email = 'Enter a valid email address';
    if (f.phone && !/^03\d{9}$/.test(f.phone.replace(/[\s-]/g, ''))) v['profile.phone'] = 'Use the format 03001234567';
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) v.password = 'At least 8 characters with a letter and a number';
    if (f.confirm !== f.password) v.confirm = 'Passwords do not match';
    return v;
  };
  const submit = async (e) => {
    e.preventDefault(); setFormErr('');
    const v = validate(); setErrs(v); if (Object.keys(v).length) return;
    setBusy(true);
    try {
      await register({ fullName: f.fullName.trim(), username: f.username.trim(), email: f.email.trim(), password: f.password, profile: { phone: f.phone, university: f.university } });
      toast.success('Account created. Welcome to Basera!'); navigate('/student', { replace: true });
    } catch (err) { setFormErr(errorMessage(err)); const fe = fieldErrors(err); setErrs({ ...fe, ...(fe.phone && { 'profile.phone': fe.phone }) }); } finally { setBusy(false); }
  };

  return (
    <Shell title="Create your account" subtitle="Sign up as a student to save hostels and request beds.">
      <form className="form" onSubmit={submit} noValidate>
        {formErr && <div className="formerr" role="alert">{formErr}</div>}
        <Field label="Full name" error={errs.fullName}><input className="input" value={f.fullName} onChange={set('fullName')} autoComplete="name" autoFocus /></Field>
        <div className="frow">
          <Field label="Username" error={errs.username}><input className="input" value={f.username} onChange={set('username')} autoComplete="username" /></Field>
          <Field label="Email" error={errs.email}><input className="input" type="email" value={f.email} onChange={set('email')} autoComplete="email" /></Field>
        </div>
        <div className="frow">
          <Field label="Mobile (optional)" error={errs['profile.phone']}><input className="input" value={f.phone} onChange={set('phone')} placeholder="03XX XXXXXXX" autoComplete="tel" /></Field>
          <Field label="University (optional)"><input className="input" value={f.university} onChange={set('university')} /></Field>
        </div>
        <Password value={f.password} onChange={(v) => setF({ ...f, password: v })} error={errs.password} autoComplete="new-password" hint="At least 8 characters, with a letter and a number" />
        <Password label="Confirm password" value={f.confirm} onChange={(v) => setF({ ...f, confirm: v })} error={errs.confirm} autoComplete="new-password" />
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="small muted" style={{ textAlign: 'center' }}>Already registered? <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 700 }}>Log in</Link></p>
      </form>
    </Shell>
  );
}

export function ForgotPassword() {
  const [identifier, setIdentifier] = useState('');
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!identifier.trim()) return setErr('Enter your email or username');
    setBusy(true);
    try { setResult(await authApi.forgot({ identifier: identifier.trim() })); } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
  };
  return (
    <Shell title="Forgot password" subtitle="Enter your email or username and we will generate a reset link.">
      {result ? (
        <div className="stack">
          <div className="formok">{result.message}</div>
          {result.devResetUrl
            ? <><p className="small muted">This demo has no mail server, so the link is shown here (and printed in the API console). In production it would be emailed.</p><a className="btn btn-accent btn-block" href={new URL(result.devResetUrl).pathname}>Open reset link</a></>
            : <p className="small muted">If an account matches, check your email for the link. It expires in 30 minutes.</p>}
          <Link to="/login" className="btn btn-ghost btn-block">Back to log in</Link>
        </div>
      ) : (
        <form className="form" onSubmit={submit} noValidate>
          {err && <div className="formerr" role="alert">{err}</div>}
          <Field label="Email or username"><input className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoFocus /></Field>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Please wait…' : 'Send reset link'}</button>
          <Link to="/login" className="small muted" style={{ textAlign: 'center' }}>Back to log in</Link>
        </form>
      )}
    </Shell>
  );
}

export function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [f, setF] = useState({ password: '', confirm: '' });
  const [errs, setErrs] = useState({});
  const [formErr, setFormErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setFormErr('');
    const v = {};
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) v.password = 'At least 8 characters with a letter and a number';
    if (f.confirm !== f.password) v.confirm = 'Passwords do not match';
    setErrs(v); if (Object.keys(v).length) return;
    setBusy(true);
    try { await authApi.reset(token, { password: f.password }); toast.success('Password updated. Please log in'); navigate('/login', { replace: true }); }
    catch (err) { setFormErr(errorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <Shell title="Choose a new password" subtitle="Pick a strong password you have not used before.">
      <form className="form" onSubmit={submit} noValidate>
        {formErr && <div className="formerr" role="alert">{formErr}</div>}
        <Password label="New password" value={f.password} onChange={(v) => setF({ ...f, password: v })} error={errs.password} autoComplete="new-password" />
        <Password label="Confirm new password" value={f.confirm} onChange={(v) => setF({ ...f, confirm: v })} error={errs.confirm} autoComplete="new-password" />
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
      </form>
    </Shell>
  );
}
