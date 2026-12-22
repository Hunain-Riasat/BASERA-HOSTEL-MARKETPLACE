import Icon from './Icon';
import { initials } from '../../utils/format';

export const Loader = ({ label = 'Loading…', inline }) => (
  <div className={`loader ${inline ? 'inline' : ''}`} role="status"><span className="spin" /><span>{label}</span></div>
);

export const EmptyState = ({ icon = 'clip', title, text, action }) => (
  <div className="empty">
    <span className="empty-ic"><Icon name={icon} size={22} /></span>
    <h4>{title}</h4>{text && <p className="muted">{text}</p>}{action}
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div className="empty"><span className="empty-ic bad"><Icon name="ban" size={22} /></span><h4>Something went wrong</h4><p className="muted">{message}</p>{onRetry && <button className="btn btn-ghost btn-sm" onClick={onRetry}>Try again</button>}</div>
);

export const Avatar = ({ name, size = 36, tone }) => {
  const t = tone ?? ((name || '').length % 6) + 1;
  return <span className={`avatar av${t}`} style={{ width: size, height: size, fontSize: size * 0.36 }}>{initials(name)}</span>;
};

const TONES = { pending: 'warn', accepted: 'ok', declined: 'bad', cancelled: '', active: 'ok', inactive: 'bad', admin: 'info', student: '' };
const LABELS = { pending: 'Awaiting owner', accepted: 'Accepted', declined: 'Declined', cancelled: 'Cancelled', active: 'Active', inactive: 'Inactive', admin: 'Owner/Admin', student: 'Student' };
export const StatusPill = ({ value }) => <span className={`pill ${TONES[value] ?? ''}`}>{LABELS[value] || value}</span>;

export const StatCard = ({ icon, label, value, hint, tone = '' }) => (
  <div className={`card stat ${tone}`}>
    <span className="stat-ic"><Icon name={icon} /></span>
    <div><div className="stat-v">{value}</div><div className="stat-l">{label}</div>{hint && <div className="small muted">{hint}</div>}</div>
  </div>
);

export const Field = ({ label, error, hint, children }) => (
  <label className={`field ${error ? 'has-err' : ''}`}>
    <span className="flabel">{label}</span>
    {children}
    {error ? <span className="ferr">{error}</span> : hint ? <span className="small muted">{hint}</span> : null}
  </label>
);

export const PageHead = ({ title, subtitle, actions }) => (
  <div className="page-head"><div><h2>{title}</h2>{subtitle && <p className="muted">{subtitle}</p>}</div>{actions && <div className="row">{actions}</div>}</div>
);

export const SearchBox = ({ value, onChange, placeholder = 'Search…' }) => (
  <div className="searchbox"><Icon name="search" size={16} /><input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></div>
);
