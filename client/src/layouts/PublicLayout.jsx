import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homeFor } from '../components/ProtectedRoute';

export default function PublicLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <>
      <header className="site-head">
        <div className="container">
          <Link to="/" className="logo">basera<i>.</i></Link>
          <nav className="mainnav" aria-label="Main">
            <NavLink to="/" end>Find hostels</NavLink>
            <a href="/#about">About</a>
            <a href="/#contact">Contact</a>
          </nav>
          <div className="head-actions" style={{ marginLeft: 'auto' }}>
            {user ? (
              <>
                <Link className="btn btn-text" to={homeFor(user)}>Dashboard</Link>
                <button className="btn btn-ghost" onClick={async () => { await logout(() => navigate('/')); }}>Log out</button>
              </>
            ) : (
              <>
                <Link className="btn btn-text" to="/login">Log in</Link>
                <Link className="btn btn-primary" to="/signup">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="site-foot">
        <div className="container cols">
          <div className="stack"><Link to="/" className="logo">basera<i>.</i></Link><p className="small muted" style={{ maxWidth: '34ch' }}>Verified hostels for students and job-holders across Pakistan.</p></div>
          <div className="small muted stack" style={{ gap: 4 }}><b style={{ color: 'var(--ink)' }}>Basera</b><span>Lahore, Pakistan</span><a href="mailto:hunainriasat@gmail.com">Want to purchase? hunainriasat@gmail.com</a><span>© 2026 Basera. Student Hostel Marketplace.</span></div>
        </div>
      </footer>
    </>
  );
}
