import React, { useState } from 'react';
import { useLang, useData, useModal } from '../context';
import { Icon, Stat, Modal } from '../components/UI';
import QueueCard, { useQueueActions } from '../components/Queue';
import { today, age, initials } from '../utils';

/* ---------- confirm modal (note to doctor) ---------- */
function SendModal({ p, onSent }) {
  const { t } = useLang(); const { closeModal } = useModal(); const { send } = useQueueActions();
  const [note, setNote] = useState('');
  const confirm = async () => { closeModal(); await send(p.id, note.trim()); onSent(); };
  return (
    <Modal>
      <h3>{t('recFound')}</h3>
      <div className="card patbar" style={{ margin: '12px 0' }}><span className="av">{initials(p.name)}</span>
        <div><h3 style={{ margin: 0 }}>{p.name}</h3><small>{p.id} · {age(p.dob)} yrs · {p.gender} · Blood {p.blood}</small></div><div className="grow"></div>
        {p.allergies?.length ? <span className="chip bad">⚠ {p.allergies.join(', ')}</span> : null}</div>
      <label style={{ display: 'block', fontSize: 13, color: 'var(--mu)', marginTop: 8 }}>{t('sendNote')}<textarea rows="2" placeholder={t('sendNotePh')} value={note} onChange={e => setNote(e.target.value)} /></label>
      <div className="acts"><button className="btn ghost" onClick={closeModal}>{t('cancel')}</button><button className="btn" onClick={confirm}><Icon n="send" s={16} /> {t('recSend')}</button></div>
    </Modal>
  );
}

export default function Reception() {
  const { t } = useLang(); const { DB, findP } = useData(); const { showModal } = useModal();
  const [v, setV] = useState(''); const [msg, setMsg] = useState(null);
  const todayStr = today();
  const todayReqs = DB.receptionQueue.filter(r => r.created_at?.startsWith(todayStr));
  const waiting = DB.receptionQueue.filter(r => r.status === 'waiting');
  const seenToday = todayReqs.filter(r => r.status === 'accepted' || r.status === 'done').length;

  const doSend = () => {
    const val = v.trim();
    if (!val) { setMsg(null); return; }
    const p = findP(val);
    if (!p) { setMsg({ text: t('recNotFound'), bg: '#fdeaea', c: '#b02a2a' }); return; }
    if (DB.receptionQueue.find(r => r.patient_id === p.id && r.status === 'waiting')) { setMsg({ text: t('recAlreadyWaiting'), bg: '#fff4e0', c: '#b36b00' }); return; }
    showModal(<SendModal p={p} onSent={() => { setV(''); setMsg(null); }} />);
  };

  return (
    <>
      <div className="reception-hero">
        <h2>{t('recTitle')}</h2><p>{t('recSub')}</p>
        <div className="reception-form">
          <input placeholder={t('recPlaceholder')} autoComplete="off" value={v} onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); doSend(); } }} />
          <button className="btn" onClick={doSend}><Icon n="send" s={18} /> {t('recSend')}</button>
        </div>
        <div style={{ marginTop: 14 }}>{msg ? <div className="note" style={{ display: 'block', background: msg.bg, color: msg.c }}>{msg.text}</div> : null}</div>
      </div>
      <div className="stats">
        <Stat l={t('recToday')} v={todayReqs.length} i="inbox" /><Stat l={t('recInQueue')} v={waiting.length} i="clock" /><Stat l={t('recSeenToday')} v={seenToday} i="check" />
      </div>
      <div className="grid2" style={{ marginTop: 0 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}><h3 style={{ margin: 0 }}>{t('recQueue')}</h3><span className="chip">{waiting.length} {t('waiting')}</span></div>
          {waiting.length ? waiting.map(r => <QueueCard key={r.id} r={r} status="waiting" />) : <div className="empty"><Icon n="inbox" s={32} /><p>{t('recQueueEmpty')}</p></div>}
        </div>
        <div className="card">
          <h3>{t('recRecent')}</h3>
          {todayReqs.length ? todayReqs.slice(0, 10).map(r => <QueueCard key={r.id} r={r} status={r.status} />) : <div className="empty"><Icon n="inbox" s={32} /><p>{t('empty')}</p></div>}
        </div>
      </div>
    </>
  );
}
