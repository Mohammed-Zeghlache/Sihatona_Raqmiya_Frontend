import React from 'react';
import { useLang, useGo } from '../context';
import { Icon } from '../components/UI';
import { LANGS, LANG_FLAGS } from '../i18n';

export default function Language() {
  const { t, lang, setLang } = useLang(); const { go } = useGo();
  return (
    <div className="lang-page">
      <button className="btn ghost sm lang-back" onClick={() => go('dash')}><Icon n="arrowLeft" s={16} /> {t('back')}</button>
      <h2>{t('languageSettings')}</h2>
      <p className="sub">{t('languageSettingsSub')}</p>
      <div className="lang-options">
        {Object.entries(LANGS).map(([c, n]) => (
          <div key={c} className={'lang-option ' + (lang === c ? 'on' : '')} onClick={() => setLang(c)}>
            <div className={'flag ' + c}>{LANG_FLAGS[c]}</div>
            <div className="info"><b>{n}</b><small>{t('lang_' + c + '_desc')}</small></div>
            <div className="check">{lang === c ? <Icon n="check" s={14} /> : null}</div>
          </div>
        ))}
      </div>
      <p className="lang-note">SIHATONA RAQMIYA — {lang === 'ar' ? 'منصة صحية رقمية' : lang === 'fr' ? 'Plateforme de santé numérique' : 'Digital Healthcare Platform'}</p>
    </div>
  );
}
