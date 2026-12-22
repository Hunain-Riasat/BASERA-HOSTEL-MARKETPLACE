import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../services/api';
import { AMENITIES, money } from '../utils/format';
import Icon from './ui/Icon';

export default function HostelCard({ hostel: h, onToggleSaved }) {
  const { user, toggleFavorite } = useAuth();
  const navigate = useNavigate();
  const [broken, setBroken] = useState(false);
  const saved = !!user?.favorites?.includes(h._id);

  const fav = async (e) => {
    e.stopPropagation();
    if (!user) { toast('Log in as a student to save hostels'); return navigate('/login', { state: { from: '/' } }); }
    if (user.role !== 'student') return toast('Only student accounts can save hostels');
    try { const now = await toggleFavorite(h._id); toast.success(now ? 'Saved' : 'Removed from saved'); onToggleSaved?.(h._id, now); }
    catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <article className="card hcard" tabIndex={0} onClick={() => navigate(`/hostels/${h._id}`)} onKeyDown={(e) => e.key === 'Enter' && navigate(`/hostels/${h._id}`)}>
      <div className="himg">
        {h.photos?.[0] && !broken && <img src={h.photos[0]} alt={h.name} loading="lazy" onError={() => setBroken(true)} />}
        <div className="tl"><span className="badge"><Icon name="shield" size={13} />Verified</span><span className="badge dark">{h.gender}</span></div>
        <div className="tr"><button className={`fav ${saved ? 'on' : ''}`} onClick={fav} aria-label={saved ? 'Remove from saved' : 'Save hostel'}><Icon name="heart" size={17} /></button></div>
      </div>
      <div className="cb">
        <h4>{h.name}</h4>
        <div className="loc"><Icon name="pin" size={15} />{h.area} · near {h.university}</div>
        <div className="meta">
          {h.rating > 0 && <span className="rating"><Icon name="star" size={14} /><b>{h.rating}</b> ({h.reviewsCount})</span>}
          <span>· {h.walkMinutes} min walk</span><span>· {h.freeBeds > 0 ? `${h.freeBeds} beds free` : 'Full'}</span>
        </div>
        <div className="amen">{h.amenities.slice(0, 3).map((a) => <span key={a}><Icon name={AMENITIES[a][0]} size={13} />{AMENITIES[a][1]}</span>)}</div>
        <div className="price"><span><b>{money(h.rent)}</b> / month</span><Icon name="right" /></div>
      </div>
    </article>
  );
}
