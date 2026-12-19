import React, { useEffect, useState } from 'react';
import { useAuth, useLang, useData, useModal, useGo, useToast } from '../context';
import { api } from '../api';
import { Icon } from './UI';
import { NAV, NL, initials } from '../utils';

export default function Layout({ view, pid, children }) {
  const { role, user, clear } = useAuth();
  const { t } = useLang();
  const { DB, refresh, loading, cur } = useData();
  const { closeModal } = useModal();
  const { go, navigate } = useGo();
  const [menu, setMenu] = useState(false);
  const [ready, setReady] = useState(false);

  // replaces render(): reload data on every navigation
  useEffect(() => {
    cur.current = { view, pid };
    closeModal();
    setMenu(false);
    refresh().then(() => setReady(true));
    // eslint-disable-next-line
  }, [view, pid, role]);

  const lab = v => role === 'patient' && v === 'myhealth' ? t('myHealthFile') : t(NL[v]);
  const logout = async () => {
    try { await api('/logout', { method: 'POST' }); } catch (e) {}
    clear(); navigate('/' + role);
  };

  if (!ready || loading) return <div className="loading-screen">Loading data from SIHATONA RAQMIYA...</div>;

  const waiting = DB.receptionQueue.filter(r => r.status === 'waiting').length;
  const u = user;
  return (
    <div className="shell">
      <aside className={'side ' + (menu ? 'open' : '')}>
        <div className="brand"><Icon n="plus" s={22} /><b>SIHATONA RAQMIYA</b></div>
        <nav>
          {NAV[role].map(([v, i]) => {
            const on = view === v || (v === 'patients' && view === 'patient') || (v === 'myhealth' && view === 'myhealth');
            return (
              <a key={v} className={on ? 'on' : ''} onClick={() => go(v)}>
                <Icon n={i} /><span>{lab(v)}</span>
                {v === 'queue' && waiting > 0 && role === 'doctor' && <span className="nav-badge pulse">{waiting}</span>}
              </a>
            );
          })}
        </nav>
        <a className={view === 'lang' ? 'on' : ''} onClick={() => go('lang')} style={{ marginTop: 10, borderTop: '1px solid rgba(255,255,255,.12)', paddingTop: 16 }}>
          <Icon n="globe" /><span>{t('languageSettings')}</span>
        </a>
        <a className="out" onClick={logout}><Icon n="out" /><span>{t('logout')}</span></a>
      </aside>
      <div className="main">
        <header>
          <button className="ib menu" onClick={() => setMenu(!menu)}><Icon n="menu" s={22} /></button>
          <h1>{lab(view)}</h1>
          <div className="grow" />
          <div className="user"><span className="av">{initials(u.name)}</span><div><b>{u.name}</b><small>{t(role)}</small></div></div>
        </header>
        <section className="content">{children}</section>
        {/* <footer>{t('note')}</footer> */}
      </div>
    </div>
  );
}
