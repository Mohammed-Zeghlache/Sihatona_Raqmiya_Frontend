import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth, useLang, useData, useGo } from '../context';
import { Icon, Stat, Empty } from '../components/UI';
import { RxTable, RxCard } from '../components/Rx';
import { MyHistory } from '../components/History';
import { byDate, age, initials } from '../utils';

/* ---------- lookup box + results ---------- */
function LookupBox({ value, setValue, onSearch }) {
  return (
    <div className="tb">
      <input className="search" placeholder="Medical ID, e.g. SID-2025-10482" value={value} onChange={e => setValue(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') onSearch(); }} />
      <button className="btn" onClick={onSearch}><Icon n="search" s={16} /> Search</button>
    </div>
  );
}

function LookupResults({ lq }) {
  const { pt, DB } = useData();
  if (!lq) return <div className="card"><Empty m="Enter a patient Medical ID to see their prescriptions" /></div>;
  const p = pt(lq.toUpperCase());
  if (!p) return <div className="card"><Empty m={'No patient found with Medical ID "' + lq + '". Check the ID and try again.'} /></div>;
  const rx = DB.prescriptions.filter(r => r.patient_id === p.id).sort(byDate);
  return (
    <>
      <div className="card patbar"><span className="av">{initials(p.name)}</span>
        <div><h3 style={{ margin: 0 }}>{p.name}</h3><small>{p.id} · {age(p.dob)} yrs · {p.gender} · Blood {p.blood}</small></div><div className="grow"></div>
        {p.allergies?.length ? <span className="chip bad">⚠ Allergies: {p.allergies.join(', ')}</span> : null}</div>
      {rx.length ? rx.map(r => <RxCard key={r.id} r={r} />) : <div className="card"><Empty m="No prescriptions for this patient" /></div>}
    </>
  );
}

function Lookup() {
  const loc = useLocation();
  const [v, setV] = useState(loc.state?.lq || ''); const [lq, setLq] = useState(loc.state?.lq || '');
  return <><LookupBox value={v} setValue={setV} onSearch={() => setLq(v.trim())} /><LookupResults lq={lq} /></>;
}

/* ---------- Dashboard ---------- */
function PharmacyDashboard() {
  const { user } = useAuth(); const { t } = useLang(); const { DB } = useData(); const { go } = useGo();
  const [v, setV] = useState('');
  const cnt = s => DB.prescriptions.filter(r => r.status === s).length;
  const mine = DB.prescriptions.filter(r => r.pharmacy_id === user.id || String(r.pharmacy_id) === String(user.id));
  return (
    <>
      <div className="stats"><Stat l="Awaiting dispensing" v={cnt('Pending')} i="pulse" /><Stat l="Dispensed by us" v={mine.length} i="pill" /><Stat l={t('Expired')} v={cnt('Expired')} i="doc" /></div>
      <div className="card" style={{ marginBottom: 16 }}><h3>{t('lookup')}</h3><LookupBox value={v} setValue={setV} onSearch={() => go('lookup', { lq: v.trim() })} /></div>
      <div className="card"><h3>Recently dispensed here</h3><RxTable list={mine.slice().sort(byDate).slice(0, 6)} /></div>
    </>
  );
}

/* ---------- Pharmacy router ---------- */
export default function Pharmacy({ view }) {
  const { user } = useAuth();
  if (view === 'lookup') return <Lookup />;
  if (view === 'history') return <MyHistory k="pharmacies" uid={user.id} />;
  return <PharmacyDashboard />;
}
