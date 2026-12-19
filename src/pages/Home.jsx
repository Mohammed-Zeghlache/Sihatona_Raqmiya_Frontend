import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useLang } from '../context';
import { Icon } from '../components/UI';
import { ROLES, RD } from '../utils';

export default function Home() {
  const { t } = useLang(); const { clear } = useAuth();
  useEffect(() => { clear(); /* eslint-disable-next-line */ }, []);
  return (
    <div className="login"><div className="lbox" style={{ width: 'min(760px,100%)' }}>
      <div className="lt"><div className="brand" style={{ padding: 0, color: 'var(--navy)' }}><Icon n="plus" s={24} /><b>SIHATONA RAQMIYA</b></div></div>
      <h2 style={{ textAlign: 'center' }}>{t('tagline')}</h2>
      <p className="muted" style={{ textAlign: 'center', marginTop: 4 }}>{t('choose')}</p>
      <div className="home-grid">
        {ROLES.map(r => (
          <Link key={r} className="home-role" to={'/' + r}><span className="ico"><Icon n={RD[r]} s={26} /></span><b>{t(r)}</b><small>{t('rd_' + r)}</small></Link>
        ))}
      </div>
      {/* <p className="note2">{t('note')}</p> */}
    </div></div>
  );
}
