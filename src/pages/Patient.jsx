import React, { useState } from 'react';
import { useAuth, useLang, useData } from '../context';
import { Stat, Empty, Chips } from '../components/UI';
import { RxCard } from '../components/Rx';
import { Timeline, PatientHero, PatientInfoGrid } from '../components/Patient';
import { byDate } from '../utils';

/* ---------- Dashboard ---------- */
function PatientDashboard() {
  const { user: p } = useAuth(); const { t } = useLang(); const { DB } = useData();
  const m = DB.prescriptions.filter(r => r.patient_id === p.id).sort(byDate);
  const c = x => m.filter(r => r.status === x).length;
  const act = m.filter(r => r.status === 'Pending');
  return (
    <>
      <div className="stats"><Stat l="Active prescriptions" v={c('Pending')} i="pulse" /><Stat l={t('Dispensed')} v={c('Dispensed')} i="pill" /><Stat l={t('Expired')} v={c('Expired')} i="doc" /></div>
      <div className="card" style={{ marginBottom: 18 }}><h3>Hello, {p.name}</h3><p>Medical ID: <b>{p.id}</b> · Blood group {p.blood}</p><p style={{ marginTop: 8 }}><Chips a={p.allergies} c="bad" /></p></div>
      <h3>Current prescriptions</h3>
      {act.length ? act.map(r => <RxCard key={r.id} r={r} />) : <div className="card"><Empty m="You have no active prescription" /></div>}
    </>
  );
}

/* ---------- My prescriptions (current & previous) ---------- */
function MyPrescriptions() {
  const { user } = useAuth(); const { t } = useLang(); const { DB } = useData();
  const [f, setF] = useState('all');
  const m = DB.prescriptions.filter(r => r.patient_id === user.id && (f === 'all' || r.status === f)).sort(byDate);
  return (
    <>
      <div className="tb"><select value={f} onChange={e => setF(e.target.value)}>{['all', 'Pending', 'Dispensed', 'Expired'].map(x => <option key={x} value={x}>{x === 'all' ? 'All prescriptions (current & previous)' : t(x)}</option>)}</select></div>
      {m.length ? m.map(r => <RxCard key={r.id} r={r} />) : <div className="card"><Empty /></div>}
    </>
  );
}

/* ---------- My health file (read-only) ---------- */
function MyHealthFile() {
  const { user: p } = useAuth();
  return (
    <>
      <PatientHero p={p} />
      <PatientInfoGrid p={p} />
      <div className="card mt"><h3>Medical timeline</h3><Timeline p={p} /></div>
    </>
  );
}

/* ---------- Patient router ---------- */
export default function PatientPortal({ view }) {
  if (view === 'rx') return <MyPrescriptions />;
  if (view === 'myhealth') return <MyHealthFile />;
  return <PatientDashboard />;
}
