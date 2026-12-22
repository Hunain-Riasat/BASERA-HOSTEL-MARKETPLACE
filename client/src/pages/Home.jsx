import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { hostelApi } from '../services/endpoints';
import { errorMessage } from '../services/api';
import useDebounce from '../hooks/useDebounce';
import HostelCard from '../components/HostelCard';
import { EmptyState, ErrorState, Loader } from '../components/ui/Misc';
import Icon from '../components/ui/Icon';
import { GENDERS } from '../utils/format';

const HERO = 'https://images.unsplash.com/photo-1463620910506-d0458143143e?auto=format&fit=crop&w=1000&q=75';
const STEPS = [['Search near your campus', 'Filter by university, area, budget and hostel type.'], ['Compare and save', 'Check facilities, distance and ratings, then save your favourites.'], ['Request your bed', 'Send a booking request. The owner accepts and the bed is yours.']];

export default function Home() {
  const [f, setF] = useState({ search: '', gender: '', area: '', maxRent: '', sort: '' });
  const [state, setState] = useState({ data: [], areas: [], total: 0, loading: true, error: null });
  const search = useDebounce(f.search);
  const results = useRef(null);
  const [attempt, setAttempt] = useState(0); // bumped by the Try again button

  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    const params = Object.fromEntries(Object.entries({ ...f, search }).filter(([, v]) => v));
    hostelApi.list(params)
      .then((r) => live && setState({ data: r.data, areas: r.areas, total: r.pagination.total, loading: false, error: null }))
      .catch((e) => live && setState((s) => ({ ...s, loading: false, error: errorMessage(e) })));
    return () => { live = false; };
  }, [search, f.gender, f.area, f.maxRent, f.sort, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const reset = () => setF({ search: '', gender: '', area: '', maxRent: '', sort: '' });
  const hasFilters = Object.values(f).some(Boolean);

  return (
    <>
      <section className="hero">
        <div className="container wrap">
          <div>
            <span className="eyebrow">Your student life starts here</span>
            <h1 style={{ marginTop: 10 }}>Find a hostel you'd send your parents to see.</h1>
            <p className="lead">Verified rooms near universities in Lahore. Real rent, reviews from people who live there.</p>
            <div className="seg" role="group" aria-label="Hostel type">
              {GENDERS.map((g) => <button key={g} type="button" className={f.gender === g ? 'on' : ''} onClick={() => set('gender', f.gender === g ? '' : g)}>{g}</button>)}
            </div>
            <form className="bar" onSubmit={(e) => { e.preventDefault(); results.current?.scrollIntoView({ behavior: 'smooth' }); }}>
              <Icon name="search" className="muted" />&nbsp;
              <input value={f.search} onChange={(e) => set('search', e.target.value)} placeholder="Search a university, area or hostel" aria-label="Search hostels" />
              <button type="submit" aria-label="Search"><Icon name="search" size={20} /></button>
            </form>
            <div className="trust"><span>COMSATS</span><span>UET</span><span>FAST</span><span>UCP</span><span>PUNJAB UNIVERSITY</span></div>
          </div>
          <div className="hero-img" style={{ backgroundImage: `url(${HERO}), var(--img1)` }} role="img" aria-label="A bright student room" />
        </div>
      </section>

      <section className="block" id="results" ref={results}>
        <div className="container">
          <div className="sec-head">
            <div className="stack" style={{ gap: 6 }}><span className="eyebrow">Verified hostels</span><h2>Hostels near campus <span className="muted small">{!state.loading && `${state.total} found`}</span></h2></div>
            {hasFilters && <button className="btn btn-ghost btn-sm" onClick={reset}>Clear filters</button>}
          </div>
          <div className="filters-row">
            <select className="input" value={f.gender} onChange={(e) => set('gender', e.target.value)} aria-label="Hostel type"><option value="">All hostels</option>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select>
            <select className="input" value={f.area} onChange={(e) => set('area', e.target.value)} aria-label="Area"><option value="">All areas</option>{state.areas.map((a) => <option key={a}>{a}</option>)}</select>
            <select className="input" value={f.maxRent} onChange={(e) => set('maxRent', e.target.value)} aria-label="Maximum rent"><option value="">Any rent</option>{[10000, 15000, 20000, 30000].map((n) => <option key={n} value={n}>Up to Rs {n.toLocaleString()}</option>)}</select>
            <select className="input" value={f.sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sort"><option value="">Recommended</option><option value="price">Price: low to high</option><option value="rating">Rating</option><option value="walk">Distance</option><option value="newest">Newest</option></select>
          </div>
          {state.loading ? <Loader label="Finding hostels…" />
            : state.error ? <ErrorState message={state.error} onRetry={() => setAttempt((n) => n + 1)} />
            : state.data.length ? <div className="grid g3">{state.data.map((h) => <HostelCard key={h._id} hostel={h} />)}</div>
            : <div className="card"><EmptyState icon="search" title="No hostels match your filters" text="Try a different area, a higher budget or clear the filters." action={<button className="btn btn-primary btn-sm" onClick={reset}>Clear filters</button>} /></div>}
        </div>
      </section>

      <section className="block alt">
        <div className="container">
          <div className="sec-head"><div className="stack" style={{ gap: 6 }}><span className="eyebrow">How Basera works</span><h2>From search to move-in in three steps</h2></div></div>
          <div className="grid g3">{STEPS.map(([t, d], i) => <div className="card step" key={t}><div className="sn">{i + 1}</div><h4>{t}</h4><p className="muted" style={{ marginTop: 6 }}>{d}</p></div>)}</div>
        </div>
      </section>

      <section className="block" id="about">
        <div className="container grid g2" style={{ alignItems: 'center', gap: 48 }}>
          <div className="stack"><span className="eyebrow">About Basera</span><h2>More than a room. A place to belong.</h2>
            <p className="muted">Finding accommodation in a new city is hard. Basera brings students and hostel owners together on one simple platform.</p>
            <p className="muted">Compare prices, explore facilities and send booking requests without visiting multiple places.</p></div>
          <div className="band" style={{ padding: 36 }}>
            <h3>Fill your empty beds this semester</h3>
            <p>List your hostel for free and manage booking requests from one dashboard.</p>
            <div><Link className="btn" to="/login">Owner login</Link></div>
          </div>
        </div>
      </section>

      <section className="block alt" id="contact">
        <div className="container stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <span className="eyebrow">Get in touch</span><h2>Need help finding a hostel?</h2><p className="muted">Basera makes your accommodation search easier.</p>
          <a className="btn btn-primary" href="mailto:hunainriasat@gmail.com"><Icon name="mail" />Contact us</a>
        </div>
      </section>
    </>
  );
}
