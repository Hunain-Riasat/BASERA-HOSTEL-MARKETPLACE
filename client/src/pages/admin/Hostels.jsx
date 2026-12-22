import { useState } from 'react';
import toast from 'react-hot-toast';
import useList from '../../hooks/useList';
import { hostelApi } from '../../services/endpoints';
import { errorMessage, fieldErrors } from '../../services/api';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Pagination from '../../components/ui/Pagination';
import Icon from '../../components/ui/Icon';
import { EmptyState, ErrorState, Field, Loader, PageHead, SearchBox } from '../../components/ui/Misc';
import { AMENITIES, GENDERS, money } from '../../utils/format';

function HostelForm({ hostel, onClose, onSaved }) {
  const edit = !!hostel;
  const [f, setF] = useState({
    name: hostel?.name || '', area: hostel?.area || '', university: hostel?.university || '', gender: hostel?.gender || 'Boys', rent: hostel?.rent ?? '', freeBeds: hostel?.freeBeds ?? 4,
    walkMinutes: hostel?.walkMinutes ?? 10, amenities: hostel?.amenities || ['wifi'], description: hostel?.description || '', photos: (hostel?.photos || []).join('\n'),
  });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggle = (a) => setF({ ...f, amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a] });

  const submit = async (e) => {
    e.preventDefault();
    const photos = f.photos.split('\n').map((s) => s.trim()).filter(Boolean);
    const v = {};
    if (f.name.trim().length < 3) v.name = 'Name must be at least 3 characters';
    if (!f.area.trim()) v.area = 'Enter the area';
    if (!f.university.trim()) v.university = 'Enter the nearest university';
    if (!(Number(f.rent) >= 1000)) v.rent = 'Rent must be at least Rs 1,000';
    if (photos.some((p) => !/^https:\/\/\S+$/.test(p))) v.photos = 'Each photo must be an https link, one per line';
    setErrs(v); if (Object.keys(v).length) return;
    setBusy(true);
    const body = { ...f, rent: Number(f.rent), freeBeds: Number(f.freeBeds), walkMinutes: Number(f.walkMinutes), photos };
    try { edit ? await hostelApi.update(hostel._id, body) : await hostelApi.create(body); toast.success(edit ? 'Hostel updated' : 'Hostel published'); onSaved(); }
    catch (err) { const fe = fieldErrors(err); setErrs({ ...fe, photos: fe.photos || Object.entries(fe).find(([k]) => k.startsWith('photos'))?.[1] }); toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <Modal title={edit ? 'Edit hostel' : 'Add a hostel'} size="lg" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="hostel-form" disabled={busy}>{busy ? 'Saving…' : edit ? 'Save changes' : 'Publish hostel'}</button></>}>
      <form id="hostel-form" className="form" onSubmit={submit} noValidate>
        <div className="frow"><Field label="Name" error={errs.name}><input className="input" value={f.name} onChange={set('name')} autoFocus /></Field><Field label="Area" error={errs.area}><input className="input" value={f.area} onChange={set('area')} /></Field></div>
        <div className="frow"><Field label="Near university" error={errs.university}><input className="input" value={f.university} onChange={set('university')} /></Field><Field label="Hostel for" error={errs.gender}><select className="input" value={f.gender} onChange={set('gender')}>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select></Field></div>
        <div className="frow"><Field label="Rent per bed (Rs / month)" error={errs.rent}><input className="input" type="number" min="1000" value={f.rent} onChange={set('rent')} /></Field><Field label="Free beds" error={errs.freeBeds}><input className="input" type="number" min="0" value={f.freeBeds} onChange={set('freeBeds')} /></Field></div>
        <Field label="Walk to campus (minutes)" error={errs.walkMinutes}><input className="input" type="number" min="0" max="120" value={f.walkMinutes} onChange={set('walkMinutes')} /></Field>
        <div className="field"><span className="flabel">Facilities</span><div className="checks">{Object.keys(AMENITIES).map((a) => <label className="check" key={a}><input type="checkbox" checked={f.amenities.includes(a)} onChange={() => toggle(a)} />{AMENITIES[a][1]}</label>)}</div></div>
        <Field label="Description" error={errs.description}><textarea className="input" maxLength={1000} value={f.description} onChange={set('description')} /></Field>
        <Field label="Photo links (https, one per line)" error={errs.photos}><textarea className="input" value={f.photos} onChange={set('photos')} placeholder="https://…" /></Field>
      </form>
    </Modal>
  );
}

export default function Hostels() {
  const list = useList((p) => hostelApi.list({ ...p, limit: 8, sort: 'newest' }), { gender: '' });
  const [form, setForm] = useState(null);
  const [confirm, setConfirm] = useState(null);
  return (
    <>
      <PageHead title="Hostels" subtitle="Everything listed on Basera." actions={<button className="btn btn-primary" onClick={() => setForm({})}><Icon name="plus" />Add hostel</button>} />
      <div className="card">
        <div className="toolbar">
          <SearchBox value={list.filters.search} onChange={(v) => list.setFilter({ search: v })} placeholder="Search name, area, university" />
          <select className="input" value={list.filters.gender} onChange={(e) => list.setFilter({ gender: e.target.value })} aria-label="Type"><option value="">All types</option>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select>
        </div>
        {list.loading ? <Loader /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : !list.data.length
          ? <EmptyState icon="bldg" title="No hostels found" action={<button className="btn btn-primary btn-sm" onClick={() => setForm({})}>Add hostel</button>} />
          : <div className="tablewrap"><table className="t"><thead><tr><th>Hostel</th><th>Type</th><th className="r">Rent</th><th className="r">Free beds</th><th className="r">Actions</th></tr></thead>
            <tbody>{list.data.map((h) => (
              <tr key={h._id}>
                <td><div className="cell-user"><div style={{ width: 52, height: 40, borderRadius: 8, background: 'var(--img1)', overflow: 'hidden', flex: 'none' }}>{h.photos[0] && <img src={h.photos[0]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />}</div><div><b>{h.name}</b><span className="small muted">{h.area} · {h.university}</span></div></div></td>
                <td><span className="pill info">{h.gender}</span></td><td className="r num">{money(h.rent)}</td><td className="r num">{h.freeBeds}</td>
                <td><div className="acts"><button className="icon-btn sm" title="Edit" aria-label={`Edit ${h.name}`} onClick={() => setForm({ hostel: h })}><Icon name="edit" size={15} /></button><button className="icon-btn sm danger" title="Delete" aria-label={`Delete ${h.name}`} onClick={() => setConfirm(h)}><Icon name="trash" size={15} /></button></div></td>
              </tr>))}</tbody></table></div>}
        <Pagination pagination={list.pagination} onPage={list.setPage} />
      </div>
      {form && <HostelForm hostel={form.hostel} onClose={() => setForm(null)} onSaved={() => { setForm(null); list.reload(); }} />}
      {confirm && <ConfirmDialog title="Delete this hostel?" message={`"${confirm.name}" and all of its booking requests will be permanently removed.`} confirmLabel="Delete hostel" onConfirm={() => list.act(() => hostelApi.remove(confirm._id))} onClose={() => setConfirm(null)} />}
    </>
  );
}
