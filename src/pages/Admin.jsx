import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useLang, useData, useModal, useToast } from '../context';
import { Icon, Stat, Empty, WilayaSelect, FormModal } from '../components/UI';
import { Bars, MonthColumns } from '../components/Charts';
import { RxTable, useRx } from '../components/Rx';
import { PatientTable, PatientForm, useQuickOpen } from '../components/Patient';
import { HistoryModal } from '../components/History';
import { PatientProfile } from './Doctor';
import { byDate, age, tally, FN, FP, FE, WF, FPW, FST } from '../utils';

/* ---------- Dashboard ---------- */
function AdminDashboard() {
  const { t } = useLang(); const { DB, pt, inW, wilaya } = useData();
  const P = DB.patients.filter(p => inW(p.wilaya)), R = DB.prescriptions.filter(r => inW(pt(r.patient_id)?.wilaya)),
    D = DB.doctors.filter(d => inW(d.wilaya)), H = DB.pharmacies.filter(x => inW(x.wilaya));
  const c = x => R.filter(r => r.status === x).length, rate = R.length ? Math.round(c('Dispensed') / R.length * 100) : 0;
  const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], now = new Date(), mo = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)), k = d.toISOString().slice(0, 7);
    mo.push([MN[d.getUTCMonth()] + ' ' + String(d.getUTCFullYear()).slice(2), R.filter(r => String(r.issued_date || '').startsWith(k)).length]);
  }
  const bk = a => a < 18 ? 0 : a < 35 ? 1 : a < 50 ? 2 : a < 65 ? 3 : 4;
  const ages = ['0–17', '18–34', '35–49', '50–64', '65+'].map((g, i) => [g, P.filter(p => bk(age(p.dob)) === i).length]);
  const Card = ({ h, children }) => <div className="card"><h3>{h}</h3>{children}</div>;
  return (
    <>
      <div className="tb"><WilayaSelect /><span className="muted" style={{ alignSelf: 'center' }}>{wilaya === 'all' ? 'National view — all wilayas' : 'Wilaya: ' + wilaya}</span></div>
      <div className="stats">
        <Stat l={t('patients')} v={P.length} i="users" /><Stat l={t('doctors')} v={D.length} i="user" /><Stat l={t('pharmacies')} v={H.length} i="store" />
        <Stat l={t('prescriptions')} v={R.length} i="doc" /><Stat l="Dispensing rate" v={rate + '%'} i="pill" /><Stat l={t('Pending')} v={c('Pending')} i="pulse" />
      </div>
      <div className="grid2" style={{ marginTop: 0 }}>
        <Card h="Prescriptions per month"><MonthColumns mo={mo} /></Card>
        <Card h="Prescription status"><Bars e={tally(R.map(r => r.status))} n={3} cm={{ Pending: '#e69a1a', Dispensed: '#12a36b', Expired: '#d64545' }} /></Card>
        <Card h="Patients by wilaya (top 8)"><Bars e={tally(P.map(p => p.wilaya))} n={8} /></Card>
        <Card h="Most prescribed medications"><Bars e={tally(R.flatMap(r => (r.items || []).map(i => i.name)))} n={7} /></Card>
        <Card h="Chronic diseases"><Bars e={tally(P.flatMap(p => p.chronic || []))} n={6} /></Card>
        <Card h="Patients by age group"><Bars e={ages} n={5} /></Card>
      </div>
      <div className="two mt">
        <div className="card"><h3>Recent prescriptions</h3><RxTable list={R.slice().sort(byDate).slice(0, 6)} /></div>
        <div className="card"><h3>{t('activity')}</h3><ul className="act">{DB.activity.slice(0, 8).map((a, i) => (
          <li key={i}><i></i><div>{a.message}<small>{a.created_at ? a.created_at.split('T').join(' ').slice(0, 16) : ''}</small></div></li>))}</ul></div>
      </div>
    </>
  );
}

/* ---------- Patients list (shared admin + doctor) ---------- */
export function PatientsList() {
  const { role } = useAuth(); const { t } = useLang(); const { showModal } = useModal(); const quickOpen = useQuickOpen();
  const loc = useLocation();
  const [q, setQ] = useState(loc.state?.q || '');
  return (
    <>
      <div className="tb">
        {role === 'admin' ? <WilayaSelect /> : null}
        <input className="search" placeholder={t('search')} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') quickOpen(q, setQ); }} />
        <button className="btn ghost" onClick={() => quickOpen(q, setQ)}><Icon n="search" s={16} /> Open</button>
        {role === 'admin' ? <button className="btn" onClick={() => showModal(<PatientForm />)}><Icon n="plus" s={16} /> {t('add')}</button> : null}
      </div>
      <div className="card"><PatientTable q={q} /></div>
    </>
  );
}

/* ---------- Prescriptions list (shared admin + doctor) ---------- */
export function RxList() {
  const { role, user } = useAuth(); const { t } = useLang(); const { DB, pt, dr, inW } = useData(); const { newRx } = useRx();
  const [q, setQ] = useState(''); const [f, setF] = useState('all');
  const ql = q.toLowerCase();
  const list = DB.prescriptions.filter(r => (role !== 'doctor' || r.doctor_id === user.id) && inW(pt(r.patient_id)?.wilaya) && (f === 'all' || r.status === f)
    && (!ql || (r.id + pt(r.patient_id)?.name + r.patient_id + dr(r.doctor_id)?.name).toLowerCase().includes(ql))).sort(byDate);
  return (
    <>
      <div className="tb">
        {role === 'admin' ? <WilayaSelect /> : null}
        <input className="search" placeholder="Search patient, Rx ID or doctor…" value={q} onChange={e => setQ(e.target.value)} />
        <select value={f} onChange={e => setF(e.target.value)}>{['all', 'Pending', 'Dispensed', 'Expired'].map(s => <option key={s} value={s}>{s === 'all' ? 'All statuses' : t(s)}</option>)}</select>
        {role === 'doctor' ? <button className="btn" onClick={() => newRx()}><Icon n="plus" s={16} /> {t('newRx')}</button> : null}
      </div>
      <div className="card"><RxTable list={list} /></div>
    </>
  );
}

/* ---------- Doctors / pharmacies ---------- */
const ENT = {
  doctors: { cols: [['name', 'Name'], ['specialty', 'Specialty'], ['phone', 'Phone'], ['email', 'Email'], ['wilaya', 'Wilaya'], ['created_at', 'Created'], ['status', 'Status']],
    f: [{ ...FN, l: 'Full name (Dr. …)' }, { k: 'specialty', l: 'Specialty', r: 1 }, FP, FE, WF, FPW, FST] },
  pharmacies: { cols: [['name', 'Pharmacy'], ['pharmacist', 'Pharmacist'], ['address', 'Address'], ['phone', 'Phone'], ['wilaya', 'Wilaya'], ['created_at', 'Created'], ['status', 'Status']],
    f: [{ k: 'name', l: 'Pharmacy name', r: 1 }, { k: 'pharmacist', l: 'Pharmacist name', r: 1 }, { k: 'address', l: 'Address', r: 1, w: 1 }, FP, WF, FPW, FST] }
};

function EntityForm({ k, id }) {
  const { DB, refresh } = useData(); const { toast } = useToast(); const { closeModal } = useModal();
  const E = ENT[k], x = id ? DB[k].find(e => e.id === id) : { wilaya: 'Alger' };
  return <FormModal title={(id ? 'Edit ' : 'Add ') + (k === 'doctors' ? 'doctor' : 'pharmacy') + ' account'} fields={E.f} values={x} onSave={async d => {
    try {
      if (id) { await api('/' + k + '/' + id, { method: 'PUT', body: JSON.stringify(d) }); toast('Saved'); }
      else {
        const payload = { ...d, code: (k === 'doctors' ? 'D' : 'PH') + String(DB[k].length + 1).padStart(2, '0') };
        await api('/' + k, { method: 'POST', body: JSON.stringify(payload) }); toast('Saved');
      }
      closeModal(); refresh({ silent: true });
    } catch (err) { toast(err.message, 'e'); }
  }} />;
}

function EntityList({ k }) {
  const { t } = useLang(); const { DB, inW } = useData(); const { showModal } = useModal();
  const E = ENT[k];
  return (
    <>
      <div className="tb"><WilayaSelect /><div className="grow"></div><button className="btn" onClick={() => showModal(<EntityForm k={k} />)}><Icon n="plus" s={16} /> Add</button></div>
      <div className="card"><div className="tw"><table>
        <thead><tr><th>ID</th>{E.cols.map(c => <th key={c[0]}>{c[1]}</th>)}<th></th></tr></thead>
        <tbody>{DB[k].filter(x => inW(x.wilaya)).map(x => (
          <tr key={x.id}><td><b>{x.id}</b></td>{E.cols.map(c => <td key={c[0]}>{x[c[0]] ?? (c[0] === 'status' ? 'Active' : '')}</td>)}
            <td style={{ whiteSpace: 'nowrap' }}><button className="btn ghost sm" onClick={() => showModal(<HistoryModal k={k} id={x.id} />)}>History</button>{' '}
              <button className="btn ghost sm" onClick={() => showModal(<EntityForm k={k} id={x.id} />)}>{t('edit')}</button></td></tr>))}</tbody>
      </table></div></div>
    </>
  );
}

/* ---------- Admin router ---------- */
export default function Admin({ view, pid }) {
  if (view === 'patients') return <PatientsList />;
  if (view === 'patient') return <PatientProfile pid={pid} />;
  if (view === 'doctors') return <EntityList k="doctors" />;
  if (view === 'pharmacies') return <EntityList k="pharmacies" />;
  if (view === 'rx') return <RxList />;
  return <AdminDashboard />;
}
