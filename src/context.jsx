import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { api } from './api';
import { L } from './i18n';
import { normPatient, normDoctor, normPharmacy, normRx, normQueue, normActivity } from './utils';

/* ================= Lang ================= */
const LangCtx = createContext();
export const useLang = () => useContext(LangCtx);
export function LangProvider({ children }) {
  const [lang, setLangState] = useState('en');
  const setLang = l => setLangState(l);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  const t = k => L[lang][k] ?? L.en[k] ?? k;
  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>;
}

/* ================= Toast ================= */
const ToastCtx = createContext();
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [s, setS] = useState({ msg: '', err: false, show: false });
  const h = useRef();
  const toast = (msg, e) => {
    setS({ msg, err: !!e, show: true });
    clearTimeout(h.current);
    h.current = setTimeout(() => setS(x => ({ ...x, show: false })), 3000);
  };
  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      {createPortal(<div id="toast" className={(s.err ? 'err ' : '') + (s.show ? 'show' : '')}>{s.msg}</div>, document.body)}
    </ToastCtx.Provider>
  );
}

/* ================= Auth ================= */
const AuthCtx = createContext();
export const useAuth = () => useContext(AuthCtx);
export function AuthProvider({ children }) {
  const [s, setS] = useState({ role: null, user: null });
  const login = (role, user) => setS({ role, user });
  const clear = () => setS({ role: null, user: null });
  const setUser = user => setS(x => ({ ...x, user }));
  return <AuthCtx.Provider value={{ ...s, login, clear, setUser }}>{children}</AuthCtx.Provider>;
}

/* ================= Data (replaces window.DB) ================= */
const DataCtx = createContext();
export const useData = () => useContext(DataCtx);
const EMPTY = { patients: [], doctors: [], pharmacies: [], prescriptions: [], receptionQueue: [], visits: [], activity: [], doctorHistory: [], pharmacyHistory: [] };
export function DataProvider({ children }) {
  const auth = useAuth();
  const A = useRef(auth); A.current = auth;
  const [DB, setDB] = useState(EMPTY);
  const DBr = useRef(DB); DBr.current = DB;
  const [loading, setLoading] = useState(false);
  const [wilaya, setWilaya] = useState('all');
  const cur = useRef({ view: 'dash', pid: null });

  const refresh = useCallback(async (o = {}) => {
    const { role, user, setUser } = A.current;
    if (!role) return;
    const { view, pid } = cur.current;
    const g = (p, m) => api(p).catch(() => []).then(r => (Array.isArray(r) ? r : []).map(m));
    const n = {};
    if (!o.silent) setLoading(true);
    try {
      if (role === 'admin') {
        [n.patients, n.doctors, n.pharmacies, n.prescriptions, n.receptionQueue, n.activity] = await Promise.all([
          g('/patients', normPatient), g('/doctors', normDoctor), g('/pharmacies', normPharmacy),
          g('/prescriptions', normRx), g('/queue', normQueue), g('/activity', normActivity)]);
      } else if (role === 'doctor') {
        [n.patients, n.prescriptions, n.receptionQueue] = await Promise.all([g('/patients', normPatient), g('/prescriptions', normRx), g('/queue', normQueue)]);
        if (view === 'history' || !DBr.current.doctorHistory?.length) n.doctorHistory = await api('/history/doctor').catch(() => []);
      } else if (role === 'reception') {
        [n.patients, n.receptionQueue] = await Promise.all([g('/patients', normPatient), g('/queue', normQueue)]);
      } else if (role === 'pharmacy') {
        [n.prescriptions, n.patients] = await Promise.all([g('/prescriptions', normRx), g('/patients', normPatient)]);
        if (view === 'history' || !DBr.current.pharmacyHistory?.length) n.pharmacyHistory = await api('/history/pharmacy').catch(() => []);
      } else if (role === 'patient') {
        n.prescriptions = await g('/prescriptions', normRx);
        try {
          const all = await g('/patients', normPatient);
          const me = all.find(p => p.id === user.id);
          if (me) { setUser({ ...user, ...me }); n.patients = [me]; }
        } catch (e) {}
      }
      if (pid && role !== 'pharmacy') n.visits = await api('/visits/' + pid).catch(() => []);
    } catch (err) { console.error('Load error', err); }
    setDB(d => ({ ...d, ...n }));
    setLoading(false);
  }, []);

  const pt = id => DB.patients.find(p => p.id === id);
  const dr = id => DB.doctors.find(d => d.id === id);
  const phm = id => DB.pharmacies.find(p => p.id === id);
  const findP = v => DB.patients.find(p => p.id?.toLowerCase() === v.trim().toLowerCase() || p.name?.toLowerCase() === v.trim().toLowerCase());
  const inW = w => wilaya === 'all' || w === wilaya;
  const patch = p => setDB(d => ({ ...d, ...p }));

  return <DataCtx.Provider value={{ DB, patch, refresh, loading, cur, pt, dr, phm, findP, wilaya, setWilaya, inW }}>{children}</DataCtx.Provider>;
}

/* ================= Modal (replaces modal()/closeModal()) ================= */
const ModalCtx = createContext();
export const useModal = () => useContext(ModalCtx);
export function ModalProvider({ children }) {
  const [m, setM] = useState(null);
  const showModal = node => setM(node);
  const closeModal = () => setM(null);
  return (
    <ModalCtx.Provider value={{ showModal, closeModal }}>
      {children}
      {createPortal(<div id="modal">{m}</div>, document.body)}
    </ModalCtx.Provider>
  );
}

/* ================= Navigation helpers ================= */
export function useGo() {
  const navigate = useNavigate();
  const { role } = useAuth();
  return {
    navigate,
    go: (v, state) => { navigate(`/${role}/${v}`, { state }); window.scrollTo(0, 0); },
    openP: id => { navigate(`/${role}/patient/${encodeURIComponent(id)}`); window.scrollTo(0, 0); }
  };
}

export function AppProviders({ children }) {
  return (
    <LangProvider><ToastProvider><AuthProvider><DataProvider><ModalProvider>{children}</ModalProvider></DataProvider></AuthProvider></ToastProvider></LangProvider>
  );
}
