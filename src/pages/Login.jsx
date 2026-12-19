import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useLang, useData, useGo } from '../context';
import { Icon } from '../components/UI';

const SHOW_DEMO = true;

export default function Login({ role: r }) {
  const { t } = useLang(); const { login } = useAuth(); const { setWilaya } = useData(); const { navigate } = useGo();
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState('');
  const luRef = useRef();
  useEffect(() => { luRef.current?.focus(); }, [r]);

  const enter = (role, user) => { setWilaya('all'); login(role, user); navigate(`/${role}/dash`); };

  const enterReception = async () => {
    try { const { user } = await api('/login/reception', { method: 'POST' }); enter('reception', user); }
    catch (e) { alert(e.message); }
  };

  const doLogin = async e => {
    e.preventDefault();
    if (!u.trim() || !p) { setErr('Please fill in both fields'); return; }
    setErr('');
    try {
      const { user } = await api('/login', { method: 'POST', body: JSON.stringify({ role: r, name: u.trim(), password: p }) });
      enter(r, user);
    } catch (e2) { setErr(e2.message); }
  };

  if (r === 'reception') return (
    <div className="login"><div className="login-wrap"><div className="login-card">
      <div className="lc-brand"><Icon n="inbox" s={30} /></div>
      <h2 className="lc-title">{t('reception')}</h2>
      <p className="lc-sub">{t('rd_reception')}</p>
      <div className="reception-entry"><button className="btn" onClick={enterReception}>{t('enterReception')}</button></div>
      <p className="lc-hint" style={{ textAlign: 'center', marginTop: 14 }}>{t('receptionNoLogin')}</p>
      {/* <p className="lc-note">{t('note')}</p> */}
    </div></div></div>
  );

  const pat = r === 'patient';
  const demo = pat ? 'SID-2025-10482 / 48213' : r === 'doctor' ? 'Mourad Haddad / Haddad@01' : r === 'pharmacy' ? 'Karima Boucetta / Boucetta@01' : 'Admin Demo / Admin@2026';
  const nameLabel = pat ? t('loginNamePatient') : r === 'doctor' ? t('loginNameDoctor') : r === 'pharmacy' ? t('loginNamePharmacy') : t('loginNameAdmin');
  const namePlaceholder = pat ? 'SID-2025-10482' : r === 'doctor' ? 'e.g. Ahmed Benali' : r === 'pharmacy' ? 'e.g. Karim Haddad' : 'e.g. Admin';
  const passLabel = pat ? t('loginCode') : t('loginPass');

  return (
    <div className="login"><div className="login-wrap">
      <form className="login-card" onSubmit={doLogin}>
        <Link className="lc-back" to="/"><span style={{ display: 'inline-flex' }}><Icon n="arrowLeft" s={16} /></span> {t('loginBack')}</Link>
        <div className="lc-brand"><Icon n="plus" s={30} /></div>
        <h2 className="lc-title">{t(r)}</h2>
        <p className="lc-sub">{t('loginTitle')} · SIHATONA RAQMIYA</p>
        <div className="lc-field"><label htmlFor="lu">{nameLabel}</label><input id="lu" ref={luRef} autoComplete="off" placeholder={namePlaceholder} value={u} onChange={e => setU(e.target.value)} /></div>
        <div className="lc-field"><label htmlFor="lp">{passLabel}</label>
          <input id="lp" type="password" autoComplete="new-password" placeholder={pat ? '5 digits' : '••••••'} {...(pat ? { inputMode: 'numeric', maxLength: 5 } : {})} value={p} onChange={e => setP(e.target.value)} /></div>
        {r === 'doctor' ? <p className="lc-hint">{t('loginNoDr')}</p> : null}
        <div className="lc-err">{err}</div>
        <button className="btn lc-btn"><Icon n="lock" s={16} /> {t('loginSubmit')}</button>
        {SHOW_DEMO ? <div className="lc-demo">{t('loginDemo')}: <b>{demo}</b></div> : null}
        {/* <p className="lc-note">{t('note')}</p> */}

      </form>
    </div></div>
  );
}
