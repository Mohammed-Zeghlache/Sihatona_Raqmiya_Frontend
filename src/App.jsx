import React, { useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AppProviders, useAuth } from './context';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Language from './pages/Language';
import Admin from './pages/Admin';
import Doctor from './pages/Doctor';
import Pharmacy from './pages/Pharmacy';
import PatientPortal from './pages/Patient';
import Reception from './pages/Reception';
import { ROLES, NAV } from './utils';

const PAGES = { admin: Admin, doctor: Doctor, pharmacy: Pharmacy, patient: PatientPortal, reception: Reception };

/* Role guard: replaces sync() — #/role → login, #/role/view/id → app */
function RoleGate() {
  const { role: r, view: v, id } = useParams();
  const { role, user, clear } = useAuth();
  const ok = ROLES.includes(r);

  // navigating to another role's route signs the current user out
  useEffect(() => { if (ok && role && role !== r) clear(); /* eslint-disable-next-line */ }, [r]);

  if (!ok) return <Navigate to="/" replace />;
  if (!role || role !== r) return <Login role={r} />;

  const allowed = NAV[role].map(n => n[0]).concat(['patient', 'lang', 'myhealth']);
  const view = allowed.includes(v) ? v : 'dash';
  const pid = role === 'patient' ? user.id : id ? decodeURIComponent(id) : null;
  const Page = PAGES[role];
  return (
    <Layout view={view} pid={pid}>
      {view === 'lang' ? <Language /> : <Page key={view + pid} view={view} pid={pid} />}
    </Layout>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppProviders>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/:role/:view?/:id?" element={<RoleGate />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppProviders>
    </HashRouter>
  );
}
