import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { useLang, useData, useGo } from '../context';
import { Icon, Badge, Stat, Empty, Modal } from './UI';
import { useRx } from './Rx';
// import { today, addDays, age, fmt } from '../utils';
import { today, addDays, age, fmt, localDate } from '../utils';
import { useModal } from '../context';

/* ---------- build normalized items from API history rows ---------- */
export function buildHistoryItems(k, id, src = [], prescriptions = []) {
  const items = [];
  // const sliceDate = v => (v || '').toString().slice(0, 10);
  const sliceDate = localDate;
 const sliceTime = v => {
  const s = (v || '').toString();
  if (s.length >= 16 && s.includes('T')) {
    const d = new Date(s);
    return isNaN(d) ? s.slice(11, 16) : String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  if (s.length >= 5 && s.includes(':')) return s.slice(0, 5);
  return '';
};
  const parseItems = raw => {
    let list = raw;
    if (typeof list === 'string') { try { list = JSON.parse(list); } catch (e) { list = []; } }
    return Array.isArray(list) ? list : [];
  };
  const seen = new Set();
  for (const h of src) {
    if (k === 'doctors') {
      const isConsult = h.action === 'consultation_added' || h.action === 'patient_accepted' || h.action === 'patient_declined';
      if (isConsult) {
        items.push({ kind: 'consultation', date: sliceDate(h.visit_date || h.created_at), time: sliceTime(h.visit_time || h.created_at),
          detail: { patient_id: h.patient_id, reason: h.reason || h.details || h.action || 'Consultation', diagnosis: h.visit_diagnosis || h.diagnosis || '', notes: h.visit_notes || '', doctor_id: id } });
      } else {
        const rxId = h.prescription_id || h.id;
        if (rxId) seen.add(String(rxId));
        items.push({ kind: 'prescription', date: sliceDate(h.issued_date || h.created_at), time: sliceTime(h.issued_time || h.created_at),
          detail: { id: rxId, patient_id: h.patient_id, doctor_id: id, issued_date: sliceDate(h.issued_date), issued_time: h.issued_time || '', valid_until: sliceDate(h.valid_until),
            diagnosis: h.diagnosis || '', note: h.note || '', status: h.status || 'Pending', items: parseItems(h.items) } });
      }
    } else {
      const rxId = h.prescription_id || h.id;
      if (rxId) seen.add(String(rxId));
      items.push({ kind: 'dispensed', date: sliceDate(h.dispensed_at || h.created_at || h.issued_date), time: sliceTime(h.dispensed_at || h.created_at),
        detail: { id: rxId, patient_id: h.patient_id, patient_name: h.patient_name, patient_dob: h.patient_dob, patient_gender: h.patient_gender, patient_blood: h.patient_blood,
          doctor_id: h.doctor_id || null, pharmacy_id: id, issued_date: sliceDate(h.issued_date), dispensed_at: h.dispensed_at || h.created_at,
          diagnosis: h.diagnosis || h.details || '', items: parseItems(h.items) } });
    }
  }
  // Fallback for pharmacy: prescriptions dispensed by this pharmacy even if history table is incomplete
  if (k === 'pharmacies' && id) {
    const dispensed = (prescriptions || []).filter(r => r && String(r.pharmacy_id) === String(id) && (r.status === 'Dispensed' || r.dispensed_at));
    for (const r of dispensed) {
      if (r.id && seen.has(String(r.id))) continue;
      if (r.id) seen.add(String(r.id));
      items.push({ kind: 'dispensed', date: sliceDate(r.dispensed_at || r.issued_date || r.created_at), time: sliceTime(r.dispensed_at || r.issued_time),
        detail: { id: r.id, patient_id: r.patient_id, doctor_id: r.doctor_id || null, pharmacy_id: id, issued_date: sliceDate(r.issued_date), dispensed_at: r.dispensed_at || null,
          diagnosis: r.diagnosis || '', items: parseItems(r.items) } });
    }
  }
  return items;
}

/* ---------- single history item ---------- */
export function HistoryItem({ x }) {
  const { t } = useLang(); const { pt, dr, phm } = useData(); const { openP } = useGo(); const { showRx } = useRx();
  const [open, setOpen] = useState(false);
  const r = x.detail, k = x.kind;
  const p = pt(r.patient_id) || (r.patient_id ? { id: r.patient_id, name: r.patient_name || r.patient_id, dob: r.patient_dob, gender: r.patient_gender, blood: r.patient_blood } : null);
  const iconName = k === 'consultation' ? 'clock' : k === 'dispensed' ? 'pill' : 'doc';
  const iconCls = k === 'consultation' ? 'visit' : 'rx';
  const medsLine = (r.items || []).map(i => (i.name + ' ' + (i.dose || '')));
  let title, sub, meta, extra;
  if (k === 'consultation') {
    title = r.reason || 'Consultation';
    sub = `${t('patient')}: ${p?.name || ''} ${p ? `(${p.id})` : ''}`;
    meta = r.diagnosis ? <span className="chip">{t('diagnosis')}: {r.diagnosis}</span> : null;
    extra = <dl><dt>{t('patient')}</dt><dd>{p?.name || ''} {p ? `· ${p.id} · ${age(p.dob)} yrs` : ''}</dd><dt>{t('diagnosis')}</dt><dd>{r.diagnosis || '—'}</dd><dt>{t('notes')}</dt><dd>{r.notes || '—'}</dd></dl>;
  } else if (k === 'prescription') {
    title = <>{t('issued')} {r.id} <Badge s={r.status} /></>;
    sub = `${t('patient')}: ${p?.name || ''} ${p ? `(${p.id})` : ''} · ${t('medications')}: ${(r.items || []).length}`;
    meta = r.diagnosis ? <span className="chip">{t('diagnosis')}: {r.diagnosis}</span> : null;
    extra = <dl><dt>{t('patient')}</dt><dd>{p?.name || ''} {p ? `· ${p.id} · ${age(p.dob)} yrs · Blood ${p.blood}` : ''}</dd><dt>{t('diagnosis')}</dt><dd>{r.diagnosis || '—'}</dd>
      <dt>{t('medications')}</dt><dd>{(r.items || []).map((i, n) => <React.Fragment key={n}>{i.name + ' ' + (i.dose || '')} — {i.freq || ''} · {i.duration || ''}<br /></React.Fragment>)}</dd>
      {r.note ? <><dt>{t('notes')}</dt><dd>{r.note}</dd></> : null}</dl>;
  } else {
    title = `${t('dispensedFilter')} ${r.id}`;
    sub = `${t('patient')}: ${p?.name || ''} ${p ? `(${p.id})` : ''} · ${(r.items || []).length} ${t('medications')}`;
    meta = r.dispensed_at ? <span className="chip">{t('dispensedOn')}: {fmt(r.dispensed_at)}</span> : null;
    extra = <dl><dt>{t('patient')}</dt><dd>{p?.name || ''} {p ? `· ${p.id}` : ''}</dd><dt>{t('doctor')}</dt><dd>{dr(r.doctor_id)?.name || '—'}</dd>
      <dt>{t('dispensedOn')}</dt><dd>{fmt(r.dispensed_at) || '—'} {r.pharmacy_id ? `· ${t('by')} ${phm(r.pharmacy_id)?.name || ''}` : ''}</dd>
      <dt>{t('medications')}</dt><dd>{medsLine.map((m, n) => <React.Fragment key={n}>{m}<br /></React.Fragment>)}</dd></dl>;
  }
  return (
    <div className={'hist-item ' + (open ? 'open' : '')}>
      <div className={'hi-ico ' + iconCls}><Icon n={iconName} s={18} /></div>
      <div className="hi-main">
        <b>{title}</b>
        <div className="hi-sub">{sub}</div>
        {meta ? <div className="hi-meta">{meta}</div> : null}
        <div className="hi-expand">{extra}</div>
      </div>
      <div className="hi-side">
        <span className="hi-time">{x.time || ''}</span>
        <div className="hi-actions">
          <button className="btn ghost sm" onClick={e => { setOpen(!open); e.stopPropagation(); }}>{t('expand')}</button>
          {k !== 'consultation' ? <button className="btn ghost sm" onClick={() => showRx(r.id)}>{t('view')}</button>
            : <button className="btn ghost sm" onClick={() => openP(r.patient_id)}>{t('patient')}</button>}
        </div>
      </div>
    </div>
  );
}

/* ---------- one day ---------- */
export function DayGroup({ d, items, isOpen, onToggle, doc }) {
  const { t, lang } = useLang();
  const todayStr = today(), yest = addDays(todayStr, -1);
  const loc = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-GB';
  const dObj = new Date(d + 'T00:00:00');
  if (isNaN(dObj)) return null;
  const dw = dObj.toLocaleDateString(loc, { weekday: 'short' });
  const dd = String(dObj.getDate()).padStart(2, '0');
  const mm = dObj.toLocaleDateString(loc, { month: 'short' });
  const pCount = items.filter(x => x.kind === 'prescription' || x.kind === 'dispensed').length;
  const vCount = items.filter(x => x.kind === 'consultation').length;
  return (
    <div className="day-group">
      <div className={'day-head ' + (isOpen ? 'open' : '')} onClick={onToggle}>
        <div className="dico"><span className="dw">{dw}</span>{dd}</div>
        <div className="dinfo"><b>{d === todayStr ? t('today') : d === yest ? t('yesterday') : dd + ' ' + mm + ' ' + dObj.getFullYear()}</b><small>{d}</small></div>
        <div className="dcount">
          {pCount ? <span className="chip">{pCount} {doc ? t('prescriptionsFilter') : t('dispensedFilter')}</span> : null}
          {vCount ? <span className="chip">{vCount} {t('visitsFilter')}</span> : null}
        </div>
        <span className="toggle"><Icon n="chevron" s={20} /></span>
      </div>
      <div className={'day-body ' + (isOpen ? 'open' : '')}>{items.map((x, i) => <HistoryItem key={i} x={x} />)}</div>
    </div>
  );
}

/* ---------- full history view (filters + grouped days) ---------- */
export function HistoryView({ k, id, rows }) {
  const { t } = useLang(); const { DB } = useData();
  const [hFrom, setFrom] = useState(''); const [hTo, setTo] = useState(''); const [hFilter, setFilter] = useState('all'); const [hSearch, setSearch] = useState(''); const [hOpen, setOpen] = useState({});
  const { pt } = useData();
  const doc = k === 'doctors';
  const all = buildHistoryItems(k, id, rows, DB.prescriptions).filter(x => x.date && !isNaN(new Date(x.date)));
  const todayStr = today(), yest = addDays(todayStr, -1);
  let list = all.slice();
  if (hFrom) list = list.filter(x => x.date >= hFrom);
  if (hTo) list = list.filter(x => x.date <= hTo);
  if (hFilter === 'prescriptions') list = list.filter(x => x.kind === 'prescription' || x.kind === 'dispensed');
  else if (hFilter === 'visits') list = list.filter(x => x.kind === 'consultation');
  else if (hFilter === 'dispensed') list = list.filter(x => x.kind === 'dispensed');
  if (hSearch) {
    const q = hSearch.toLowerCase();
    list = list.filter(x => {
      const r = x.detail;
      if (x.kind === 'consultation') return (r.reason + '' + (r.diagnosis || '') + (r.notes || '')).toLowerCase().includes(q) || ((pt(r.patient_id)?.name || '') + '' + (pt(r.patient_id)?.id || '')).toLowerCase().includes(q);
      const p = pt(r.patient_id) || {};
      return (r.id + ' ' + (p.name || r.patient_name || '') + ' ' + (p.id || '') + ' ' + (r.diagnosis || '')).toLowerCase().includes(q);
    });
  }
  const groups = {};
  list.forEach(x => { (groups[x.date] = groups[x.date] || []).push(x); });
  const dates = Object.keys(groups).sort((a, b) => b.localeCompare(a));
  const counts = { prescription: 0, consultation: 0, dispensed: 0 };
  list.forEach(x => counts[x.kind] = (counts[x.kind] || 0) + 1);
  const activePreset = (() => {
    if (!hFrom && !hTo) return '';
    if (hFrom === todayStr && hTo === todayStr) return 'today';
    if (hFrom === yest && hTo === yest) return 'yesterday';
    if (hFrom === addDays(todayStr, -6) && hTo === todayStr) return 'week';
    if (hFrom === addDays(todayStr, -29) && hTo === todayStr) return 'month';
    return 'custom';
  })();
  const setPreset = p => {
    const [f, to] = p === 'today' ? [today(), today()] : p === 'yesterday' ? [addDays(today(), -1), addDays(today(), -1)] : p === 'week' ? [addDays(today(), -6), today()] : p === 'month' ? [addDays(today(), -29), today()] : ['', ''];
    setFrom(f); setTo(to); setOpen({});
  };
  const fLabel = v => v === 'all' ? t('all') : v === 'prescriptions' ? t('prescriptionsFilter') : v === 'visits' ? t('visitsFilter') : t('dispensedFilter');
  const pLabel = p => p === 'week' ? t('thisWeek') : p === 'month' ? t('thisMonth') : t(p);
  return (
    <>
      <div className="stats">
        <Stat l={t('actions')} v={list.length} i="pulse" /><Stat l={t('prescriptionsFilter')} v={counts.prescription} i="doc" />
        <Stat l={t('visitsFilter')} v={counts.consultation} i="clock" /><Stat l={t('dispensedFilter')} v={counts.dispensed} i="pill" />
      </div>
      <div className="hist-toolbar">
        <input className="search" placeholder={t('searchHist')} value={hSearch} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }} />
        <div className="date-range">
          <label>{t('from')}</label><input type="date" value={hFrom} onChange={e => setFrom(e.target.value)} />
          <label>{t('to')}</label><input type="date" value={hTo} onChange={e => setTo(e.target.value)} />
          {hFrom || hTo ? <button className="btn ghost sm" onClick={() => { setFrom(''); setTo(''); }}>{t('clear')}</button> : null}
        </div>
      </div>
      <div className="quick" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {['all', 'prescriptions', 'visits', 'dispensed'].map(v => <button key={v} className={'btn ' + (hFilter === v ? '' : 'ghost')} onClick={() => { setFilter(v); setOpen({}); }}>{fLabel(v)}</button>)}
        <span style={{ flex: 1 }}></span>
        {['today', 'yesterday', 'week', 'month'].map(p => <button key={p} className={'btn ' + (activePreset === p ? '' : 'ghost')} onClick={() => setPreset(p)}>{pLabel(p)}</button>)}
      </div>
      {dates.length ? dates.map(d => (
        <DayGroup key={d} d={d} doc={doc} isOpen={hOpen[d] !== false}
          items={groups[d].sort((a, b) => (b.time || '').localeCompare(a.time || ''))}
          onToggle={() => setOpen(o => ({ ...o, [d]: o[d] === false ? true : false }))} />
      )) : <div className="hist-empty"><Icon n="calendar" s={32} /><p>{hSearch || hFrom || hTo || hFilter !== 'all' ? t('noHistSearch') : t('noHist')}</p></div>}
    </>
  );
}

/* ---------- own history (doctor / pharmacy "History" tab) ---------- */
export function MyHistory({ k, uid }) {
  const { t } = useLang(); const { DB, patch } = useData();
  const key = k === 'doctors' ? 'doctorHistory' : 'pharmacyHistory';
  const [err, setErr] = useState('');
  useEffect(() => {
    api(k === 'doctors' ? '/history/doctor' : '/history/pharmacy')
      .then(rows => patch({ [key]: rows || [] }))
      .catch(e => setErr(e.message));
    // eslint-disable-next-line
  }, []);
  return (
    <>
      <div className="hist-intro" style={{ marginBottom: 14 }}>
        <h3 style={{ margin: 0 }}>{t('histTitle')}</h3>
        <p className="muted" style={{ fontSize: 13 }}>{t('histSub')}</p>
      </div>
      {err ? <div className="card"><div className="note" style={{ display: 'block', background: '#fdeaea', color: '#b02a2a' }}>{err}</div></div>
        : <HistoryView k={k} id={uid} rows={DB[key]} />}
    </>
  );
}

/* ---------- admin: history of a doctor / pharmacy (histE) ---------- */
export function HistoryModal({ k, id }) {
  const { DB } = useData(); const { closeModal } = useModal();
  const x = DB[k].find(e => e.id === id);
  const [rows, setRows] = useState(null); const [err, setErr] = useState('');
  useEffect(() => {
    const path = k === 'doctors' ? '/history/doctor' : '/history/pharmacy';
    const params = k === 'doctors' ? `?doctor_id=${encodeURIComponent(id)}` : `?pharmacy_id=${encodeURIComponent(id)}`;
    api(path + params).then(setRows).catch(e => setErr(e.message));
  }, [k, id]);
  return (
    <Modal wide>
      <h3>{x.name} — History</h3>
      <small>{x.id} · {x.wilaya || ''} · Account created {x.created_at ? x.created_at.split('T')[0] : '—'} · {x.status || 'Active'}</small>
      <div style={{ marginTop: 14 }}>
        {err ? <div className="note" style={{ display: 'block', background: '#fdeaea', color: '#b02a2a' }}>{err}</div>
          : rows ? <HistoryView k={k} id={id} rows={rows} /> : <Empty m="Loading history…" />}
      </div>
      <div className="acts"><button className="btn ghost" onClick={closeModal}>Close</button></div>
    </Modal>
  );
}
