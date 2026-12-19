import React from 'react';
import { useData, useLang, useToast } from '../context';
import { api } from '../api';
import { age, initials, fmt } from '../utils';

/* Queue actions (sendToDoctor / accept / decline / done) */
export function useQueueActions() {
  const { refresh } = useData(); const { t } = useLang(); const { toast } = useToast();
  const run = async (fn, msg) => { try { await fn(); if (msg) toast(msg); refresh({ silent: true }); } catch (err) { toast(err.message, 'e'); } };
  return {
    send: (pid, note) => run(() => api('/queue', { method: 'POST', body: JSON.stringify({ patient_id: pid, note }) }), t('recSent')),
    accept: id => run(() => api('/queue/' + id + '/accept', { method: 'POST' }), t('reqAccepted')),
    decline: id => run(() => api('/queue/' + id + '/decline', { method: 'POST' }), t('reqDeclined')),
    done: id => run(() => api('/queue/' + id + '/done', { method: 'POST' }))
  };
}

/* req-card — used by reception (status) and doctor (actions) */
export default function QueueCard({ r, status, extra, children }) {
  const { pt } = useData(); const { t } = useLang();
  const p = pt(r.patient_id); if (!p) return null;
  const labels = { waiting: t('waiting'), accepted: t('accepted'), declined: t('declined'), done: t('done') };
  return (
    <div className="req-card">
      <span className="av">{initials(p.name)}</span>
      <div className="pinfo">
        <b>{p.name}</b>
        <small>{p.id} · {age(p.dob)} yrs · {p.gender} · Blood {p.blood}</small>
        {r.note && <small style={{ color: 'var(--amber)' }}>📝 {r.note}</small>}
        {extra}
      </div>
      {status ? (
        <div style={{ textAlign: 'end', display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
          <span className={`req-status ${['waiting', 'accepted', 'declined', 'done'].includes(status) ? status : 'waiting'}`}>{labels[status] || status}</span>
          <small className="muted">{fmt(r.created_at)}</small>
        </div>
      ) : <div className="req-actions">{children}</div>}
    </div>
  );
}
