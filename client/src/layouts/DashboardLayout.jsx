import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/ui/Icon';
import { Avatar } from '../components/ui/Misc';

export default function DashboardLayout({ variant, nav }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => setOpen(false), [location.pathname]);

  const current = nav.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)));
  const doLogout = async () => { await logout(() => navigate('/', { replace: true })); toast.success('Logged out'); };

  return (
    <div className={`dash ${variant} ${open ? 'open' : ''}`}>
      <aside className="side" aria-label="Dashboard navigation">
        <Link to="/" className="logo">basera<i>.</i></Link>
        <div className="role">{variant === 'admin' ? 'Owner / Admin' : 'Student'}</div>
        {nav.map((n) => <NavLink key={n.to} to={n.to} end={n.end}><Icon name={n.icon} />{n.label}</NavLink>)}
        <div className="grow" />
        <Link to="/"><Icon name="home" />Browse hostels</Link>
        <button className="nl" onClick={doLogout}><Icon name="out" />Log out</button>
      </aside>
      <div className="scrim" onClick={() => setOpen(false)} />
      <div className="dash-main">
        <header className="topbar">
          <button className="icon-btn burger" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <b>{current?.label || 'Dashboard'}</b>
          <span className="grow" />
          <div className="who"><Avatar name={user.fullName} /><div><b>{user.fullName}</b><span className="small muted t">{variant === 'admin' ? 'Owner/Admin' : 'Student'}</span></div></div>
        </header>
        <div className="content"><Outlet /></div>
      </div>
    </div>
  );
}
