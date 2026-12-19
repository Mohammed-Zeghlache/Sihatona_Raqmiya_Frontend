import React, { useRef, useState } from 'react';
import { api } from '../api';
import { useAuth, useLang, useData, useModal, useToast } from '../context';
import { Icon, Modal, Badge, Empty } from './UI';
import { age, fmt, today, hhmm, stamp, addDays, initials, MEDS, FREQ, DUR, allergyHit } from '../utils';

/* ---------- Table of prescriptions ---------- */
export function RxTable({ list }) {
  const { t } = useLang(); const { pt, dr } = useData(); const { showRx } = useRx();
  if (!list.length) return <Empty />;
  return (
    <div className="tw"><table>
      <thead><tr><th>ID</th><th>Patient</th><th>Doctor</th><th>Issued</th><th>Valid until</th><th>Meds</th><th>Status</th><th></th></tr></thead>
      <tbody>{list.map(r => (
        <tr key={r.id}>
          <td><b>{r.id}</b></td>
          <td>{pt(r.patient_id)?.name || ''}<small>{r.patient_id}</small></td>
          <td>{dr(r.doctor_id)?.name || ''}</td>
          <td>{r.issued_date}{r.issued_time ? <small>{r.issued_time}</small> : null}</td>
          <td>{r.valid_until}</td>
          <td>{(r.items || []).length}</td>
          <td><Badge s={r.status} /></td>
          <td><button className="btn ghost sm" onClick={() => showRx(r.id)}>{t('view')}</button></td>
        </tr>))}</tbody>
    </table></div>
  );
}

/* ---------- Prescription card ---------- */
export function RxCard({ r }) {
  const { role } = useAuth(); const { t } = useLang(); const { pt, dr, phm } = useData(); const { dispense } = useRx();
  const p = pt(r.patient_id), d = dr(r.doctor_id);
  const foot = r.status === 'Pending'
    ? (role === 'pharmacy' ? <button className="btn" onClick={() => dispense(r.id)}><Icon n="pill" s={16} /> {t('dispense')}</button> : <small>Awaiting dispensing at a pharmacy</small>)
    : r.status === 'Dispensed'
      ? <small className="okt">✔ Dispensed on {r.dispensed_at ? fmt(r.dispensed_at) : '—'} by {phm(r.pharmacy_id)?.name || '—'}. Cannot be dispensed again.</small>
      : <small className="badt">This prescription has expired and cannot be dispensed.</small>;
  return (
    <div className="card rxc">
      <div className="rxh">
        <div>
          <h3 style={{ margin: 0 }}>{r.id} <Badge s={r.status} /></h3>
          <small>Issued {r.issued_date}{r.issued_time ? ' ' + r.issued_time : ''} · Valid until {r.valid_until} · {p?.name || ''} ({p?.id || ''})</small>
          {r.diagnosis ? <><br /><small>Diagnosis: {r.diagnosis}</small></> : null}
        </div>
        <div className="rxd"><b>{d?.name || ''}</b><small>{d?.specialty || ''} · {d?.phone || ''}</small></div>
      </div>
      <div className="tw"><table>
        <thead><tr><th>Medication</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Instructions</th></tr></thead>
        <tbody>{(r.items || []).map((i, k) => <tr key={k}><td><b>{i.name}</b></td><td>{i.dose}</td><td>{i.freq}</td><td>{i.duration}</td><td>{i.notes || '—'}</td></tr>)}</tbody>
      </table></div>
      <div className="rxf">{foot}</div>
    </div>
  );
}

/* ---------- Printable ordonnance ---------- */
export function Ordonnance({ r }) {
  const { pt, dr, phm } = useData(); const p = pt(r.patient_id), d = dr(r.doctor_id);
  return (
    <div className="ord">
      <div className="oh">
        <div><b style={{ fontSize: 17 }}>{d?.name || ''}</b><br /><small>{d?.specialty || ''} · {d?.phone || ''} · {d?.email || ''}</small></div>
        <div className="ol"><Icon n="plus" s={24} /> SIHATONA RAQMIYA</div>
      </div>
      <div className="om"><span>Rx N° <b>{r.id}</b></span><span>Issued: <b>{r.issued_date}{r.issued_time ? ' ' + r.issued_time : ''}</b></span><span>Valid until: <b>{r.valid_until}</b></span><span><Badge s={r.status} /></span></div>
      <p><b>Patient:</b> {p?.name || ''} · {p?.id || ''} · {p ? age(p.dob) : ''} yrs · {p?.gender || ''} · Blood {p?.blood || ''}</p>
      {p?.allergies?.length ? <p className="badt"><b>Allergies:</b> {p.allergies.join(', ')}</p> : null}
      {r.diagnosis ? <p><b>Diagnosis:</b> {r.diagnosis}</p> : null}
      <ol className="omd">{(r.items || []).map((i, k) => (
        <li key={k}><b>{i.name} — {i.dose}</b><br />{i.freq} · for {i.duration}{i.notes ? <><br /><i className="muted">{i.notes}</i></> : null}</li>))}</ol>
      {r.note ? <p><b>Note to pharmacist:</b> {r.note}</p> : null}
      <div className="osg">
        <small>{r.status === 'Dispensed' ? '✔ Dispensed ' + fmt(r.dispensed_at) + ' by ' + (phm(r.pharmacy_id)?.name || '') : 'Digitally issued via SIHATONA RAQMIYA (demo document)'}</small>
        <div style={{ textAlign: 'end' }}><small>Doctor's signature</small><br /><b>{d?.name || ''}</b></div>
      </div>
    </div>
  );
}

/* ---------- Dispense confirmation ---------- */
function DispenseModal({ r }) {
  const { t } = useLang(); const { pt, refresh } = useData(); const { closeModal } = useModal(); const { toast } = useToast();
  const doDisp = async () => {
    closeModal();
    try { await api('/prescriptions/' + r.id + '/dispense', { method: 'POST' }); toast(r.id + ' marked as dispensed'); refresh({ silent: true }); }
    catch (err) { toast(err.message, 'e'); }
  };
  return (
    <Modal>
      <h3>{t('dispense')}</h3>
      <p style={{ margin: '10px 0' }}>Confirm that <b>{r.id}</b> for <b>{pt(r.patient_id)?.name || ''}</b> has been handed to the patient. This cannot be undone.</p>
      <div className="acts"><button className="btn ghost" onClick={closeModal}>{t('cancel')}</button><button className="btn" onClick={doDisp}>{t('dispense')}</button></div>
    </Modal>
  );
}

/* ---------- View prescription modal ---------- */
function RxView({ r }) {
  const { role } = useAuth(); const { t } = useLang(); const { closeModal } = useModal(); const { dispense } = useRx();
  return (
    <Modal wide>
      <Ordonnance r={r} />
      <div className="acts">
        <button className="btn ghost" onClick={closeModal}>Close</button>
        <button className="btn ghost" onClick={() => window.print()}>Print</button>
        {role === 'pharmacy' && r.status === 'Pending' && <button className="btn" onClick={() => dispense(r.id)}>{t('dispense')}</button>}
      </div>
    </Modal>
  );
}

/* ---------- Hook: showRx / dispense / newRx ---------- */
export function useRx() {
  const { DB } = useData(); const { toast } = useToast(); const { showModal } = useModal();
  const showRx = x => {
    let r = typeof x === 'object' ? x : DB.prescriptions.find(p => p.id === x);
    const id = typeof x === 'object' ? x.id : x;
    if (!r) {
      const h = [...(DB.doctorHistory || []), ...(DB.pharmacyHistory || [])].find(h => (h.prescription_id || h.id) === id);
      if (h) {
        let items = h.items;
        if (typeof items === 'string') { try { items = JSON.parse(items); } catch (e) { items = []; } }
        r = { id, patient_id: h.patient_id, doctor_id: h.doctor_id, issued_date: (h.issued_date || '').toString().slice(0, 10), issued_time: h.issued_time || '',
          valid_until: (h.valid_until || '').toString().slice(0, 10), diagnosis: h.diagnosis || '', note: h.note || '', status: h.status || 'Pending',
          items: Array.isArray(items) ? items : [], dispensed_at: h.dispensed_at || null, pharmacy_id: h.pharmacy_id || null };
      }
    }
    if (!r) return toast('Prescription ' + id + ' is not loaded — open the patient file to refresh.', 'e');
    showModal(<RxView r={r} />);
  };
  const dispense = id => {
    const r = DB.prescriptions.find(x => x.id === id);
    if (!r) return toast('Prescription ' + id + ' is not loaded', 'e');
    if (r.status !== 'Pending') return toast('This prescription was already ' + r.status.toLowerCase(), 'e');
    showModal(<DispenseModal r={r} />);
  };
  const newRx = pid => showModal(<NewRxModal pid={pid} />);
  return { showRx, dispense, newRx };
}

/* ---------- New prescription (catalog + med rows + allergy check) ---------- */
function NewRxModal({ pid }) {
  const { user } = useAuth(); const { t } = useLang(); const { toast } = useToast(); const { closeModal, showModal } = useModal(); const { DB, findP, refresh } = useData();
  const nid = useRef(1);
  const mk = () => ({ id: nid.current++, name: '', dose: '', freq: '', duration: '', notes: '' });
  const [rp, setRp] = useState(pid || ''); const [dx, setDx] = useState(''); const [errs, setErrs] = useState({});
  const [meds, setMeds] = useState(() => [mk()]);
  const [catq, setCatq] = useState(''); const [vd, setVd] = useState(30); const [note, setNote] = useState('');
  const p = findP(rp);
  const fill = (n, m) => { if (m) ['dose', 'freq', 'duration', 'notes'].forEach((k, j) => { if (!n[k]) n[k] = m[j + 2]; }); return n; };
  const setMed = (id, k, v) => setMeds(ms => ms.map(m => m.id === id ? { ...m, [k]: v } : m));
  const onName = (id, v) => {
    const m = MEDS.find(x => x[0].toLowerCase() === v.trim().toLowerCase());
    setMeds(ms => ms.map(r => r.id === id ? fill({ ...r, name: m ? m[0] : v }, m) : r));
  };
  const selectCat = name => {
    const m = MEDS.find(x => x[0].toLowerCase() === name.toLowerCase());
    setMeds(ms => {
      let tgt = [...ms].reverse().find(r => !r.name.trim()), list = ms;
      if (!tgt) { tgt = mk(); list = [...ms, tgt]; }
      return list.map(r => r.id === tgt.id ? fill({ ...r, name }, m) : r);
    });
  };
  const save = async () => {
    const dxv = dx.trim();
    setErrs({ p: p ? '' : 'Select an existing patient (Medical ID or full name)', d: dxv ? '' : 'Diagnosis is required' });
    if (!p || !dxv) return;
    const rows = meds.map(r => ({ name: r.name.trim(), dose: r.dose.trim(), freq: r.freq.trim(), duration: r.duration.trim(), notes: r.notes.trim() })).filter(i => Object.values(i).some(Boolean));
    if (!rows.length) return toast('Add at least one medication', 'e');
    if (rows.some(i => !(i.name && i.dose && i.freq && i.duration))) return toast('Each medication needs a name, dosage, frequency and duration', 'e');
    const bad = rows.find(i => allergyHit(p, i.name));
    if (bad) return toast(`Allergy conflict: ${p.name} is allergic to ${allergyHit(p, bad.name)} (${bad.name})`, 'e');
    try {
      const payload = { patient_id: p.id, issued_date: today(), issued_time: hhmm(), valid_until: addDays(today(), +vd), diagnosis: dxv, note: note.trim(), items: rows };
      const r = await api('/prescriptions', { method: 'POST', body: JSON.stringify(payload) });
      toast(`Prescription ${r.id} issued for ${p.name}`);
      refresh({ silent: true });
      showModal(<RxViewLazy r={{ ...payload, id: r.id, doctor_id: user.id, status: 'Pending', dispensed_at: null, pharmacy_id: null }} />);
    } catch (err) { toast(err.message, 'e'); }
  };
  const q = catq.toLowerCase();
  return (
    <Modal wide>
      <div className="rf">
        <div className="rxhead"><div><h3 style={{ margin: 0 }}>{t('newRx')}</h3><small>Rx N° Auto-generated · {stamp()}</small></div><div style={{ textAlign: 'end' }}><b>{user.name}</b><br /><small>{user.specialty || ''}</small></div></div>
        <label>Patient — Medical ID or full name *<input list="pl" value={rp} onChange={e => setRp(e.target.value)} placeholder="SID-…" autoComplete="off" />
          <datalist id="pl">{DB.patients.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</datalist><em>{errs.p}</em></label>
        <div className="pc">{p ? <>
          <span className="av">{initials(p.name)}</span>
          <div><b>{p.name}</b><small style={{ display: 'block' }}>{p.id} · {age(p.dob)} yrs · {p.gender} · Blood {p.blood} · {p.weight_kg} kg</small></div><div className="grow" />
          {p.allergies?.length ? <span className="chip bad">⚠ {t('allergies')}: {p.allergies.join(', ')}</span> : <span className="chip">{t('noAllergy')}</span>}</> : null}</div>
        <label>Diagnosis / reason for prescription *<input value={dx} onChange={e => setDx(e.target.value)} placeholder="e.g. Hypertension, controlled" autoComplete="off" /><em>{errs.d}</em></label>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}><h4 style={{ margin: 0 }}>{t('medCatalog')}</h4><small className="muted">{t('selectMed')}</small></div>
        <div className="cat-search"><input className="search" placeholder={t('drugSearch')} value={catq} onChange={e => setCatq(e.target.value)} /><button className="btn ghost sm" onClick={() => setCatq('')}>✕</button></div>
        <div className="catalog">{MEDS.filter(m => !q || m[0].toLowerCase().includes(q) || (m[5] || '').toLowerCase().includes(q)).map(m => (
          <div key={m[0]} className="cat-item" onClick={() => selectCat(m[0])}><b>{m[0]}</b><small>{m[1] || ''} · {m[5] || 'General'}</small></div>))}</div>
        <div style={{ marginTop: 12 }}>{meds.map((r, i) => {
          const h = p && allergyHit(p, r.name.trim());
          return (
            <div className="mrow" key={r.id}><span className="mn">{i + 1}</span>
              <div className="mg">
                <label className="mw">Medication<input list="medlist" placeholder="Pick from the catalog or type" value={r.name} onChange={e => onName(r.id, e.target.value)} autoComplete="off" /></label>
                <label>Dosage<input placeholder="500 mg" value={r.dose} onChange={e => setMed(r.id, 'dose', e.target.value)} /></label>
                <label>Frequency<input list="freqlist" placeholder="Twice daily" value={r.freq} onChange={e => setMed(r.id, 'freq', e.target.value)} /></label>
                <label>Duration<input list="durlist" placeholder="7 days" value={r.duration} onChange={e => setMed(r.id, 'duration', e.target.value)} /></label>
                <label className="m3">Instructions<input placeholder="Take with meals" value={r.notes} onChange={e => setMed(r.id, 'notes', e.target.value)} /></label>
                <em className="aw">{h ? `⚠ ${p.name} is allergic to ${h} — this medication cannot be prescribed` : ''}</em>
              </div>
              <button className="ib" title="Remove" onClick={() => setMeds(ms => ms.filter(m => m.id !== r.id))}>✕</button>
            </div>);
        })}</div>
        <button className="btn ghost sm" onClick={() => setMeds(ms => [...ms, mk()])}><Icon n="plus" s={14} /> Add medication</button>
        <div className="fg" style={{ marginTop: 14 }}>
          <label>Valid for<select value={vd} onChange={e => setVd(e.target.value)}>{[7, 14, 30, 60, 90].map(n => <option key={n} value={n}>{n} days</option>)}</select><small>Valid until {addDays(today(), +vd)}</small></label>
          <label>Note to pharmacist (optional)<textarea rows="2" value={note} onChange={e => setNote(e.target.value)} /></label>
        </div>
        <div className="acts"><button className="btn ghost" onClick={closeModal}>{t('cancel')}</button><button className="btn" onClick={save}>Issue prescription</button></div>
        <datalist id="medlist">{MEDS.map(m => <option key={m[0]} value={m[0]} />)}</datalist>
        <datalist id="freqlist">{FREQ.map(x => <option key={x}>{x}</option>)}</datalist>
        <datalist id="durlist">{DUR.map(x => <option key={x}>{x}</option>)}</datalist>
      </div>
    </Modal>
  );
}
const RxViewLazy = ({ r }) => <RxView r={r} />;
