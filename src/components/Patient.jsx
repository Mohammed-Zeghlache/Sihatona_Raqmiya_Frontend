import React from 'react';
import { api } from '../api';
import { useAuth, useLang, useData, useModal, useToast, useGo } from '../context';
import { Icon, Empty, Badge, Chips, KeyValue, FormModal } from './UI';
import { useRx } from './Rx';
import { age, today, hhmm, FN, FP, FE, WF } from '../utils';

/* ---------- quick open (search → profile or filtered list) ---------- */
export function useQuickOpen() {
  const { DB, findP } = useData(); const { toast } = useToast(); const { openP, go } = useGo();
  return (v, setQ) => {
    v = v.trim(); const p = v && findP(v);
    if (p) return openP(p.id);
    if (setQ) setQ(v); else go('patients', { q: v });
    if (v && !DB.patients.some(x => (x.name + x.id).toLowerCase().includes(v.toLowerCase()))) toast('No patient found for "' + v + '"', 'e');
  };
}

/* ---------- Patient table (pRows) ---------- */
export function PatientTable({ q }) {
  const { role } = useAuth(); const { t } = useLang(); const { DB, inW } = useData();
  const { showModal } = useModal(); const { openP } = useGo(); const { newRx } = useRx();
  const qq = q.trim().toLowerCase();
  const l = DB.patients.filter(p => inW(p.wilaya) && (!qq || p.name.toLowerCase().includes(qq) || p.id.toLowerCase().includes(qq)));
  if (!l.length) return <Empty />;
  return (
    <div className="tw"><table>
      <thead><tr><th>Medical ID</th><th>Name</th><th>Age / Gender</th><th>Wilaya</th><th>Blood</th><th>Registered</th><th></th></tr></thead>
      <tbody>{l.map(p => (
        <tr key={p.id}>
          <td><b>{p.id}</b></td>
          <td>{p.name}<small>{p.phone}</small></td>
          <td>{age(p.dob)} · {p.gender}</td>
          <td>{p.wilaya}</td>
          <td><span className="chip bad">{p.blood}</span></td>
          <td>{p.registered_at ? p.registered_at.split('T')[0] : '—'}</td>
          <td style={{ whiteSpace: 'nowrap' }}>
            <button className="btn ghost sm" onClick={() => openP(p.id)}>{t('view')}</button>{' '}
            {role === 'admin' ? <button className="btn ghost sm" onClick={() => showModal(<PatientForm id={p.id} />)}>{t('edit')}</button>
              : <button className="btn sm" onClick={() => newRx(p.id)}>Rx</button>}
          </td>
        </tr>))}</tbody>
    </table></div>
  );
}

/* ---------- Register / edit patient (editP + PF) ---------- */
const PF = [FN, { k: 'dob', l: 'Date of birth', t: 'date', r: 1, x: { max: today() } }, { k: 'gender', l: 'Gender', o: ['Male', 'Female'] }, FP, FE, WF,
  { k: 'address', l: 'Address', r: 1, w: 1 }, { k: 'blood', l: 'Blood group', o: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] }, { k: 'height', l: 'Height (cm)', t: 'number', r: 1, re: /^\d{2,3}$/, msg: 'Enter height in cm' },
  { k: 'weight', l: 'Weight (kg)', t: 'number', r: 1, re: /^\d{2,3}$/, msg: 'Enter weight in kg' }, { k: 'emName', l: 'Emergency contact name', r: 1 }, { k: 'emRel', l: 'Relation', r: 1 },
  { ...FP, k: 'emPhone', l: 'Emergency phone', w: 1 }, { k: 'allergies', l: 'Allergies (separate with ;)', ta: 1, w: 1 }, { k: 'chronic', l: 'Chronic diseases (;)', ta: 1, w: 1 },
  { k: 'history', l: 'Medical history (;)', ta: 1, w: 1 }, { k: 'meds', l: 'Current medications (;)', ta: 1, w: 1 }];

export function PatientForm({ id }) {
  const { pt, refresh } = useData(); const { toast } = useToast(); const { closeModal } = useModal(); const { navigate } = useGo(); const { role } = useAuth();
  const p = id ? pt(id) : { gender: 'Male', blood: 'A+', wilaya: 'Alger' }, v = { ...p };
  ['allergies', 'chronic', 'history', 'meds'].forEach(k => v[k] = (p[k] || []).join('; '));
  if (id) { v.height = p.height ?? p.height_cm; v.weight = p.weight ?? p.weight_kg; v.emName = p.emName || p.em_name; v.emRel = p.emRel || p.em_rel; v.emPhone = p.emPhone || p.em_phone; }
  return <FormModal title={id ? 'Edit patient' : 'Register new patient'} fields={PF} values={v} onSave={async d => {
    const a = s => s.split(';').map(x => x.trim()).filter(Boolean);
    const o = { ...d, height_cm: +d.height, weight_kg: +d.weight, allergies: a(d.allergies), chronic: a(d.chronic), history: a(d.history), meds: a(d.meds) };
    try {
      if (id) { await api('/patients/' + id, { method: 'PUT', body: JSON.stringify(o) }); toast('Patient updated'); }
      else {
        const res = await api('/patients', { method: 'POST', body: JSON.stringify(o) });
        toast('Registered — Medical ID: ' + res.id); navigate(`/${role}/patient/${encodeURIComponent(res.id)}`);
      }
      closeModal(); refresh({ silent: true });
    } catch (err) { toast(err.message, 'e'); }
  }} />;
}

/* ---------- Edit health details (editHealth) ---------- */
export function HealthForm({ id }) {
  const { pt, refresh } = useData(); const { toast } = useToast(); const { closeModal } = useModal();
  const p = pt(id);
  if (!p) { toast('Patient not found', 'e'); return null; }
  const v = { allergies: (p.allergies || []).join('; '), chronic: (p.chronic || []).join('; '), history: (p.history || []).join('; '), meds: (p.meds || []).join('; '),
    blood: p.blood || 'A+', height: p.height_cm || '', weight: p.weight_kg || '', emName: p.em_name || '', emRel: p.em_rel || '', emPhone: p.em_phone || '' };
  const fields = [
    { k: 'blood', l: 'Blood group', o: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
    { k: 'height', l: 'Height (cm)', t: 'number' }, { k: 'weight', l: 'Weight (kg)', t: 'number' },
    { k: 'emName', l: 'Emergency contact name' }, { k: 'emRel', l: 'Relation' }, { k: 'emPhone', l: 'Emergency phone' },
    { k: 'allergies', l: 'Allergies (separate with ;)', ta: 1, w: 1 }, { k: 'chronic', l: 'Chronic diseases (;)', ta: 1, w: 1 },
    { k: 'history', l: 'Medical history (;)', ta: 1, w: 1 }, { k: 'meds', l: 'Current medications (;)', ta: 1, w: 1 }];
  return <FormModal title={'Edit health details — ' + p.name} fields={fields} values={v} onSave={async d => {
    const a = s => (s || '').split(';').map(x => x.trim()).filter(Boolean);
    const payload = { name: p.name, dob: p.dob, gender: p.gender, phone: p.phone, email: p.email, wilaya: p.wilaya, address: p.address, blood: d.blood,
      height_cm: d.height ? parseInt(d.height) : p.height_cm, weight_kg: d.weight ? parseInt(d.weight) : p.weight_kg,
      em_name: d.emName || p.em_name, em_rel: d.emRel || p.em_rel, em_phone: d.emPhone || p.em_phone,
      allergies: a(d.allergies), chronic: a(d.chronic), history: a(d.history), meds: a(d.meds) };
    try { await api('/patients/' + id, { method: 'PUT', body: JSON.stringify(payload) }); toast('Health details updated'); closeModal(); refresh({ silent: true }); }
    catch (err) { toast(err.message, 'e'); }
  }} />;
}

/* ---------- Add consultation (addVisit) ---------- */
export function VisitForm({ pid }) {
  const { pt, refresh } = useData(); const { toast } = useToast(); const { closeModal } = useModal();
  const p = pt(pid);
  if (!p) return null;
  return <FormModal title={'Add consultation — ' + p.name} fields={[
    { k: 'reason', l: 'Reason / chief complaint', r: 1, w: 1 }, { k: 'diagnosis', l: 'Diagnosis', w: 1 }, { k: 'notes', l: 'Notes', ta: 1, w: 1 }]}
    values={{ reason: '', diagnosis: '', notes: '' }} onSave={async d => {
      try {
        await api('/visits', { method: 'POST', body: JSON.stringify({ patient_id: pid, reason: d.reason, diagnosis: d.diagnosis, notes: d.notes, visit_date: today(), visit_time: hhmm() }) });
        toast('Consultation recorded'); closeModal(); refresh({ silent: true });
      } catch (err) { toast(err.message, 'e'); }
    }} />;
}

/* ---------- Timeline ---------- */
export function Timeline({ p }) {
  const { DB, dr } = useData();
  const e = [
    ...DB.visits.filter(v => v.patient_id === p.id).map(v => ({ d: String(v.visit_date || ''), tm: v.visit_time || '', k: 'v', h: <>
      <b>{v.reason}</b><p>{v.diagnosis ? <><b>Diagnosis:</b> {v.diagnosis}. </> : null}{v.notes || ''}</p><small>{dr(v.doctor_id)?.name || ''}</small></> })),
    ...DB.prescriptions.filter(r => r.patient_id === p.id).map(r => ({ d: String(r.issued_date || ''), tm: r.issued_time || '', k: 'rx', h: <>
      <b>Prescription {r.id}</b> <Badge s={r.status} /><p>{(r.items || []).map(i => i.name + ' ' + (i.dose || '')).join(', ')}</p><small>{dr(r.doctor_id)?.name || ''}</small></> }))
  ].sort((a, b) => b.d.localeCompare(a.d));
  return e.length
    ? <ul className="tl">{e.map((x, i) => <li key={i} className={x.k}><time>{x.d}{x.tm ? ' · ' + x.tm : ''}</time><div>{x.h}</div></li>)}</ul>
    : <Empty m="No history yet" />;
}

/* ---------- Hero + info cards (shared by profile & patient health file) ---------- */
export function PatientHero({ p, children }) {
  return (
    <div className="hero">
      <span className="av lg">{p.name ? p.name.replace(/^Dr\.?\s+/, '').split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase() : ''}</span>
      <div><h2>{p.name}</h2><p>{p.id} · {age(p.dob)} yrs · {p.gender} · {p.wilaya}</p></div>
      <div className="grow" /><span className="blood">{p.blood}</span>{children}
    </div>
  );
}

export function PatientInfoGrid({ p, showCode }) {
  return (
    <div className="grid2">
      <div className="card"><h3>Personal information</h3><KeyValue rows={[['Date of birth', p.dob], ['Phone', p.phone], ['Email', p.email], ['Address', p.address + ', ' + p.wilaya], ['Registered', p.registered_at ? p.registered_at.split('T')[0] : '—'], ...(showCode ? [['Access code', p.access_code]] : [])]} /></div>
      <div className="card"><h3>Vitals &amp; emergency contact</h3><KeyValue rows={[['Blood group', p.blood], ['Height', p.height_cm + ' cm'], ['Weight', p.weight_kg + ' kg'], ['BMI', (p.weight_kg / ((p.height_cm / 100) ** 2)).toFixed(1)], ['Emergency', `${p.em_name} (${p.em_rel}) · ${p.em_phone}`]]} /></div>
      <div className="card"><h3>Allergies</h3><Chips a={p.allergies} c="bad" /><h3 className="mt">Chronic diseases</h3><Chips a={p.chronic} /></div>
      <div className="card"><h3>Current medications</h3><Chips a={p.meds} /><h3 className="mt">Medical history</h3>
        <ul className="hist">{p.history?.length ? p.history.map((h, i) => <li key={i}>{h}</li>) : <li className="muted">None recorded</li>}</ul></div>
    </div>
  );
}
