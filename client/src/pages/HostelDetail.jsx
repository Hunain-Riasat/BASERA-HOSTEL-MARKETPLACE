import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingApi, hostelApi } from '../services/endpoints';
import { errorMessage, fieldErrors } from '../services/api';
import { useAuth } from '../context/AuthContext';
import useFetch from '../hooks/useFetch';
import Icon from '../components/ui/Icon';
import { ErrorState, Field, Loader } from '../components/ui/Misc';
import { AMENITIES, money } from '../utils/format';

const Photo = ({ src, alt }) => { const [bad, setBad] = useState(false); return bad ? null : <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} />; };

export default function HostelDetail() {
  const { id } = useParams();
  const { user, toggleFavorite } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => hostelApi.get(id).then((r) => r.data), [id]);
  const [form, setForm] = useState({ moveInDate: '', stay: '1 semester' });
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState({});
  const today = new Date().toLocaleDateString('en-CA');

  if (loading) return <div className="container"><Loader label="Loading hostel…" /></div>;
  if (error) return <div className="container"><ErrorState message={error} onRetry={reload} /></div>;
  const h = data;
  const saved = !!user?.favorites?.includes(h._id);

  const save = async () => {
    if (user?.role !== 'student') { toast('Log in as a student to save hostels'); if (!user) navigate('/login', { state: { from: `/hostels/${id}` } }); return; }
    try { toast.success((await toggleFavorite(h._id)) ? 'Saved' : 'Removed from saved'); } catch (e) { toast.error(errorMessage(e)); }
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!user) { toast('Log in to request a booking'); return navigate('/login', { state: { from: `/hostels/${id}` } }); }
    setBusy(true); setErrs({});
    try { await bookingApi.create({ hostelId: h._id, ...form }); toast.success('Booking request sent'); navigate('/student/bookings'); }
    catch (err) { setErrs(fieldErrors(err)); toast.error(errorMessage(err)); reload(); } finally { setBusy(false); }
  };

  return (
    <div className="container" style={{ paddingBlock: '28px 56px' }}>
      <Link to="/" className="crumb"><Icon name="left" size={16} />All hostels</Link>
      <div className="row" style={{ gap: 8, marginBottom: 10 }}><span className="pill ok"><Icon name="shield" size={13} />Verified</span><span className="pill info">{h.gender} hostel</span></div>
      <h1 style={{ fontSize: 'clamp(28px,4vw,42px)' }}>{h.name}</h1>
      <div className="row small muted" style={{ gap: 16, margin: '10px 0 0' }}>
        {h.rating > 0 && <span className="rating"><Icon name="star" size={15} /><b>{h.rating}</b> ({h.reviewsCount} reviews)</span>}
        <span className="row" style={{ gap: 4 }}><Icon name="pin" size={15} />{h.area}, Lahore</span><span>{h.walkMinutes} min walk to {h.university}</span>
      </div>
      <div className="gallery">{(h.photos.length ? h.photos.slice(0, 5) : [null]).map((p, i) => <div className="g" key={i}>{p && <Photo src={p} alt={`${h.name} photo ${i + 1}`} />}</div>)}</div>

      <div className="detail" style={{ marginTop: 28 }}>
        <div className="stack" style={{ gap: 28 }}>
          {h.description && <div><h3 style={{ marginBottom: 8 }}>About this hostel</h3><p className="muted">{h.description}</p></div>}
          <div><h3>Facilities</h3><div className="amen-grid">{Object.keys(AMENITIES).map((a) => <div key={a} className={h.amenities.includes(a) ? '' : 'no'}><Icon name={AMENITIES[a][0]} />{AMENITIES[a][1]}</div>)}</div></div>
          <div className="small muted">Listed by {h.owner?.fullName || 'the owner'}.</div>
        </div>

        <form className="card pad form sticky" onSubmit={submit} noValidate>
          <div><b style={{ fontSize: 26 }}>{money(h.rent)}</b> <span className="muted">/ month · {h.freeBeds > 0 ? `${h.freeBeds} beds free` : 'no beds free'}</span></div>
          <div className="frow">
            <Field label="Move-in" error={errs.moveInDate}><input className="input" type="date" min={today} value={form.moveInDate} onChange={(e) => setForm({ ...form, moveInDate: e.target.value })} required /></Field>
            <Field label="Stay" error={errs.stay}><select className="input" value={form.stay} onChange={(e) => setForm({ ...form, stay: e.target.value })}><option>1 semester</option><option>1 year</option><option>Monthly</option></select></Field>
          </div>
          <div className="lines"><div><span className="muted">First month rent</span><span className="num">{money(h.rent)}</span></div><div><span className="muted">Security deposit (refundable)</span><span className="num">{money(h.rent)}</span></div><div className="tot"><span>Due at booking</span><span className="num">{money(2 * h.rent)}</span></div></div>
          {user?.role === 'admin' ? <p className="small muted">Owner/Admin accounts manage hostels and cannot book rooms.</p>
            : <div className="row between"><button type="button" className="btn btn-ghost" onClick={save}><Icon name="heart" />{saved ? 'Saved' : 'Save'}</button>
              <button className="btn btn-accent" disabled={busy || h.freeBeds < 1}>{busy ? 'Sending…' : h.freeBeds < 1 ? 'Fully booked' : 'Request booking'}</button></div>}
        </form>
      </div>
    </div>
  );
}
