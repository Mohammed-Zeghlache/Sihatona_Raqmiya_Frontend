import React, { useRef, useState } from 'react';
import { useLang, useModal, useToast, useData } from '../context';
import { WILAYAS } from '../utils';

/* ---------- Icons ---------- */
const I = {grid:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
users:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
pill:'<path d="m10.5 20.5 10-10a4.95 4.95 0 0 0-7-7l-10 10a4.95 4.95 0 0 0 7 7zM8.5 8.5l7 7"/>',
out:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
pulse:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',store:'<path d="M3 9l1-5h16l1 5M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M5 12v8h14v-8"/>',
globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
check:'<path d="M20 6 9 17l-5-5"/>',clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
send:'<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
bell:'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
x:'<path d="M18 6 6 18M6 6l12 12"/>',calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
chevron:'<path d="m6 9 6 6 6-6"/>',filter:'<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',arrowLeft:'<path d="M19 12H5M12 19l-7-7 7-7"/>',
lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',idcard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'};

export const Icon = ({ n, s = 18 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: I[n] }} />
);

/* ---------- Primitives ---------- */
export const Badge = ({ s }) => { const { t } = useLang(); return <span className={`badge ${s}`}>{t(s)}</span>; };
export const Chips = ({ a, c = '' }) => a?.length
  ? <>{a.map((x, i) => <span key={i} className={`chip ${c}`}>{x}</span>)}</>
  : <span className="muted">None recorded</span>;
export const Empty = ({ m }) => { const { t } = useLang(); return <div className="empty"><Icon n="search" s={32} /><p>{m || t('empty')}</p></div>; };
export const Stat = ({ l, v, i }) => <div className="card stat"><div className="ico"><Icon n={i} s={22} /></div><div><b>{v}</b><small>{l}</small></div></div>;
export const KeyValue = ({ rows }) => <dl>{rows.flatMap(([k, v], i) => [<dt key={'t' + i}>{k}</dt>, <dd key={'d' + i}>{v}</dd>])}</dl>;

export const WilayaSelect = () => {
  const { wilaya, setWilaya } = useData();
  return (
    <select value={wilaya} onChange={e => setWilaya(e.target.value)}>
      <option value="all">All wilayas</option>
      {WILAYAS.map(w => <option key={w}>{w}</option>)}
    </select>
  );
};

/* ---------- Modal ---------- */
export function Modal({ children, wide }) {
  const { closeModal } = useModal();
  return (
    <div className="ov" onClick={e => { if (e.target === e.currentTarget) closeModal(); }}>
      <div className={'mb ' + (wide ? 'wide' : '')}>{children}</div>
    </div>
  );
}

/* ---------- Generic validated form ---------- */
export function FormModal({ title, fields, values, onSave }) {
  const { t } = useLang(); const { closeModal } = useModal(); const { toast } = useToast();
  const ref = useRef(); const [err, setErr] = useState({});
  const save = () => {
    const d = Object.fromEntries(new FormData(ref.current)); let ok = true; const e = {};
    fields.forEach(f => {
      const val = (d[f.k] || '').trim(); let m = '';
      if (f.r && !val) m = 'This field is required';
      else if (val && f.re && !f.re.test(val.replace(/\s/g, ''))) m = f.msg;
      e[f.k] = m; if (m) ok = false; d[f.k] = val;
    });
    setErr(e);
    if (ok) onSave(d); else toast('Please fix the highlighted fields', 'e');
  };
  return (
    <Modal>
      <h3>{title}</h3>
      <form ref={ref} className="fg" onSubmit={e => e.preventDefault()} style={{ marginTop: 14 }}>
        {fields.map(f => (
          <label key={f.k} className={f.w ? 'full' : ''}>{f.l}{f.r ? ' *' : ''}
            {f.o ? <select name={f.k} defaultValue={values[f.k]}>{f.o.map(o => <option key={o}>{o}</option>)}</select>
              : f.ta ? <textarea name={f.k} rows="2" defaultValue={values[f.k] ?? ''} />
              : <input name={f.k} type={f.t || 'text'} defaultValue={values[f.k] ?? ''} {...(f.x || {})} />}
            <em>{err[f.k]}</em>
          </label>
        ))}
      </form>
      <div className="acts"><button className="btn ghost" onClick={closeModal}>{t('cancel')}</button><button className="btn" onClick={save}>{t('save')}</button></div>
    </Modal>
  );
}
