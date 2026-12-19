import React from 'react';
import { api } from '../api';
import { useAuth, useLang, useData, useModal, useToast, useGo } from '../context';
import { Icon, Stat, Empty } from '../components/UI';
import { RxTable, useRx } from '../components/Rx';
import { PatientForm, HealthForm, VisitForm, Timeline, PatientHero, PatientInfoGrid, useQuickOpen } from '../components/Patient';
import QueueCard, { useQueueActions } from '../components/Queue';
import { MyHistory } from '../components/History';
import { PatientsList, RxList } from './Admin';
import { byDate } from '../utils';

/* ---------- Dashboard ---------- */
function DoctorDashboard() {
  const { user } = useAuth(); const { t } = useLang(); const { DB } = useData(); const { go } = useGo(); const { newRx } = useRx();
  const quickOpen = useQuickOpen();
  const [q, setQ] = React.useState('');
  const m = DB.prescriptions.filter(r => r.doctor_id === user.id);
  const waiting = DB.receptionQueue.filter(r => r.status === 'waiting').length;
  return (
    <>
      {waiting ? (
        <div className="queue-alert"><div className="ico"><Icon n="bell" s={20} /></div><div><b>{waiting} {t('queueAlert')}</b><small>{t('doctorQueueSub')}</small></div>
          <button className="btn sm" onClick={() => go('queue')}><Icon n="inbox" s={14} /> {t('viewQueue')}</button></div>) : null}
      <div className="stats">
        <Stat l="My patients" v={new Set(m.map(r => r.patient_id)).size} i="users" /><Stat l="My prescriptions" v={m.length} i="doc" />
        <Stat l={t('Pending')} v={m.filter(r => r.status === 'Pending').length} i="pulse" /><Stat l={t('Dispensed')} v={m.filter(r => r.status === 'Dispensed').length} i="pill" />
      </div>
      <div className="card" style={{ marginBottom: 16 }}><h3>Find a patient</h3>
        <div className="tb" style={{ margin: 0 }}>
          <input className="search" placeholder={t('search')} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') quickOpen(q); }} />
          <button className="btn" onClick={() => quickOpen(q)}><Icon n="search" s={16} /> Search</button>
          <button className="btn ghost" onClick={() => newRx()}><Icon n="plus" s={16} /> {t('newRx')}</button>
        </div></div>
      <div className="card"><h3>Recent prescriptions</h3><RxTable list={m.slice().sort(byDate).slice(0, 6)} /></div>
    </>
  );
}

/* ---------- Queue ---------- */
function DoctorQueue() {
  const { user } = useAuth(); const { t } = useLang(); const { DB, pt } = useData(); const { openP } = useGo(); const { accept, decline, done } = useQueueActions();
  const waiting = DB.receptionQueue.filter(r => r.status === 'waiting').sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  const accepted = DB.receptionQueue.filter(r => r.status === 'accepted' && r.doctor_id === user.id).sort((a, b) => (b.accepted_at || '').localeCompare(a.accepted_at || ''));
  const f = s => s ? s.split('T').join(' ').slice(0, 16) : '';
  return (
    <>
      <div className="tb"><span className="muted" style={{ alignSelf: 'center' }}>{t('doctorQueueSub')}</span><div className="grow"></div><span className="chip bad">{waiting.length} {t('waiting')}</span></div>
      <div className="card" style={{ marginBottom: 18 }}>
        <h3>{t('doctorQueue')}</h3>
        {waiting.length ? waiting.map(r => {
          const p = pt(r.patient_id); if (!p) return null;
          return (
            <QueueCard key={r.id} r={r} extra={<small>{t('requestFrom')} {f(r.created_at)}</small>}>
              <button className="btn ok sm" onClick={() => accept(r.id)}><Icon n="check" s={14} /> {t('accept')}</button>
              <button className="btn bad sm" onClick={() => decline(r.id)}><Icon n="x" s={14} /> {t('decline')}</button>
              <button className="btn ghost sm" onClick={() => openP(p.id)}>{t('view')}</button>
            </QueueCard>);
        }) : <div className="empty"><Icon n="inbox" s={32} /><p>{t('noRequests')}</p></div>}
      </div>
      {accepted.length ? (
        <div className="card"><h3>{t('accepted')}</h3>
          {accepted.map(r => {
            const p = pt(r.patient_id); if (!p) return null;
            return (
              <QueueCard key={r.id} r={r} extra={<small>{t('requestAccepted')} {f(r.accepted_at)}</small>}>
                <button className="btn sm" onClick={() => openP(p.id)}>{t('view')}</button>
                <button className="btn ghost sm" onClick={() => done(r.id)}>{t('markDone')}</button>
              </QueueCard>);
          })}
        </div>) : null}
    </>
  );
}

/* ---------- Patient profile (doctor + admin) ---------- */
export function PatientProfile({ pid }) {
  const { role } = useAuth(); const { t } = useLang(); const { pt, DB, refresh } = useData(); const { go } = useGo(); const { newRx } = useRx();
  const { showModal } = useModal(); const { toast } = useToast();
  const p = pt(pid);
  if (!p) return <Empty />;
  const rx = DB.prescriptions.filter(r => r.patient_id === p.id).sort(byDate);
  const regenCode = async () => {
    try { const res = await api('/patients/' + p.id + '/new-code', { method: 'POST' }); toast('New access code: ' + res.access_code); refresh({ silent: true }); }
    catch (err) { toast(err.message, 'e'); }
  };
  return (
    <>
      <button className="btn ghost sm" onClick={() => go('patients')}>← {t('patients')}</button>
      <PatientHero p={p}>
        {role === 'doctor' ? <>
          <button className="btn" onClick={() => newRx(p.id)}><Icon n="plus" s={16} /> {t('newRx')}</button>
          <button className="btn ghost" onClick={() => showModal(<HealthForm id={p.id} />)}>Edit health details</button></> : null}
        {role === 'admin' ? <>
          <button className="btn ghost" onClick={() => showModal(<PatientForm id={p.id} />)}>{t('edit')}</button>
          <button className="btn ghost" onClick={regenCode}>New access code</button></> : null}
      </PatientHero>
      <PatientInfoGrid p={p} showCode={role === 'admin'} />
      <div className="card mt">
        <div className="tb" style={{ margin: '0 0 14px' }}><h3 style={{ margin: 0, alignSelf: 'center' }}>Medical timeline</h3><div className="grow"></div>
          {role === 'doctor' ? <button className="btn ghost sm" onClick={() => showModal(<VisitForm pid={p.id} />)}><Icon n="plus" s={14} /> Add consultation</button> : null}</div>
        <Timeline p={p} />
      </div>
      <div className="card mt"><h3>{t('prescriptions')}</h3><RxTable list={rx} /></div>
    </>
  );
}

/* ---------- Doctor router ---------- */
export default function Doctor({ view, pid }) {
  const { user } = useAuth();
  if (view === 'queue') return <DoctorQueue />;
  if (view === 'patients') return <PatientsList />;
  if (view === 'patient') return <PatientProfile pid={pid} />;
  if (view === 'rx') return <RxList />;
  if (view === 'history') return <MyHistory k="doctors" uid={user.id} />;
  return <DoctorDashboard />;
}
