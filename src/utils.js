// /* ---------- dates & helpers ---------- */
// export const pad = n => String(n).padStart(2, '0');
// export const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
// export const hhmm = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
// export const stamp = () => today() + ' ' + hhmm();
// export const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
// export const age = d => Math.floor((Date.now() - new Date(d)) / 31557600000);
// export const initials = n => String(n || '').replace(/^Dr\.?\s+/, '').split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
// export const fmt = s => s ? s.split('T').join(' ').slice(0, 16) : '';
// export const safeDateStr = s => (s || '').toString().slice(0, 10);
// export const byDate = (a, b) => {
//   const d1 = safeDateStr(a.issued_date || a.date || '');
//   const d2 = safeDateStr(b.issued_date || b.date || '');
//   if (d2 !== d1) return d2.localeCompare(d1);
//   return String(b.id || '').localeCompare(String(a.id || ''));
// };
// export const tally = a => { const m = {}; a.forEach(x => m[x] = (m[x] || 0) + 1); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
// export const allergyHit = (p, name) => p.allergies?.find(a => {
//   a = a.toLowerCase(); const n = (name || '').toLowerCase();
//   return n && (n.includes(a) || a.includes(n) || (a === 'penicillin' && /amoxicillin|ampicillin/.test(n)));
// });

// /* ---------- normalizers (backend → frontend) ---------- */
// export function normPatient(p) {
//   if (!p) return p;
//   return {
//     ...p,
//     registered_at: p.registered_at || p.registered || null,
//     height_cm: p.height_cm ?? p.height ?? null,
//     weight_kg: p.weight_kg ?? p.weight ?? null,
//     em_name: p.em_name || p.emName || '',
//     em_rel: p.em_rel || p.emRel || '',
//     em_phone: p.em_phone || p.emPhone || '',
//     allergies: Array.isArray(p.allergies) ? p.allergies : (p.allergies ? [p.allergies] : []),
//     chronic: Array.isArray(p.chronic) ? p.chronic : (p.chronic ? [p.chronic] : []),
//     history: Array.isArray(p.history) ? p.history : (p.history ? [p.history] : []),
//     meds: Array.isArray(p.meds) ? p.meds : (p.meds ? [p.meds] : [])
//   };
// }
// export function normDoctor(d) { if (!d) return d; return { ...d, created_at: d.created_at || d.created || null, status: d.status || 'Active' }; }
// export function normPharmacy(p) { if (!p) return p; return { ...p, created_at: p.created_at || p.created || null, status: p.status || 'Active' }; }
// export function normRx(r) {
//   if (!r) return r;
//   let items = r.items;
//   if (typeof items === 'string') { try { items = JSON.parse(items); } catch (e) { items = []; } }
//   if (!Array.isArray(items)) items = [];
//   return {
//     ...r, items,
//     issued_date: (r.issued_date || '').toString().slice(0, 10),
//     issued_time: r.issued_time || (r.issued_date && String(r.issued_date).length > 10 ? String(r.issued_date).slice(11, 16) : ''),
//     valid_until: (r.valid_until || '').toString().slice(0, 10),
//     dispensed_at: r.dispensed_at || null,
//     status: r.status || 'Pending'
//   };
// }
// export function normQueue(q) { if (!q) return q; return { ...q, created_at: q.created_at || q.created || null, accepted_at: q.accepted_at || null }; }
// export function normActivity(a) { if (!a) return a; return { ...a, created_at: a.created_at || a.at || null }; }

// /* ---------- constants ---------- */
// export const WILAYAS = ['Alger', 'Sétif', 'Constantine', 'Oran', 'Bordj Bou Arréridj', 'Blida', 'Batna', 'Tizi Ouzou', 'Annaba', 'Tlemcen'];
// export const FREQ = ['Once daily', 'Twice daily', 'Three times daily', 'Every 6 hours', 'Every 8 hours', 'As needed', 'At bedtime'];
// export const DUR = ['3 days', '5 days', '7 days', '10 days', '14 days', '30 days', '60 days', '90 days'];
// export const ROLES = ['admin', 'doctor', 'reception', 'pharmacy', 'patient'];
// export const NAV = {
//   admin: [['dash', 'grid'], ['patients', 'users'], ['doctors', 'user'], ['pharmacies', 'store'], ['rx', 'doc']],
//   doctor: [['dash', 'grid'], ['queue', 'inbox'], ['patients', 'users'], ['rx', 'doc'], ['history', 'pulse']],
//   pharmacy: [['dash', 'grid'], ['lookup', 'search'], ['history', 'pulse']],
//   patient: [['dash', 'grid'], ['rx', 'doc'], ['myhealth', 'user']],
//   reception: [['dash', 'grid']]
// };
// export const NL = { dash: 'dashboard', patient: 'patients', patients: 'patients', doctors: 'doctors', pharmacies: 'pharmacies', rx: 'prescriptions', lookup: 'lookup', history: 'history', lang: 'languageSettings', queue: 'doctorQueue', myhealth: 'myHealthFile' };
// export const RD = { admin: 'users', doctor: 'user', pharmacy: 'store', patient: 'doc', reception: 'inbox' };

// // Medication catalog (name, form, dose, freq, duration, class)
// export const MEDS = [
//   ['Amoxicillin 500mg', 'Capsule', '500 mg', 'Three times daily', '7 days', 'Antibiotic'],
//   ['Paracetamol 500mg', 'Tablet', '500 mg', 'Every 6 hours as needed', '5 days', 'Analgesic'],
//   ['Ibuprofen 400mg', 'Tablet', '400 mg', 'Twice daily with food', '5 days', 'NSAID'],
//   ['Metformin 850mg', 'Tablet', '850 mg', 'Twice daily with meals', '30 days', 'Antidiabetic'],
//   ['Amlodipine 5mg', 'Tablet', '5 mg', 'Once daily', '30 days', 'Antihypertensive'],
//   ['Omeprazole 20mg', 'Capsule', '20 mg', 'Once daily before breakfast', '14 days', 'PPI'],
//   ['Azithromycin 500mg', 'Tablet', '500 mg', 'Once daily', '3 days', 'Antibiotic'],
//   ['Salbutamol inhaler', 'Inhaler', '2 puffs', 'As needed', '30 days', 'Bronchodilator'],
//   ['Cetirizine 10mg', 'Tablet', '10 mg', 'Once daily', '7 days', 'Antihistamine'],
//   ['Atorvastatin 20mg', 'Tablet', '20 mg', 'Once daily at night', '30 days', 'Statin'],
//   ['Losartan 50mg', 'Tablet', '50 mg', 'Once daily', '30 days', 'ARB'],
//   ['Dexamethasone 0.5mg', 'Tablet', '0.5 mg', 'Twice daily', '5 days', 'Corticosteroid'],
//   ['Ciprofloxacin 500mg', 'Tablet', '500 mg', 'Twice daily', '7 days', 'Antibiotic'],
//   ['Insulin glargine', 'Injection', 'As prescribed', 'Once daily', '30 days', 'Antidiabetic'],
//   ['Furosemide 40mg', 'Tablet', '40 mg', 'Once daily in morning', '14 days', 'Diuretic']
// ];

// /* ---------- shared form field definitions ---------- */
// export const WF = { k: 'wilaya', l: 'Wilaya', o: WILAYAS };
// export const FPW = { k: 'password', l: 'Password (min. 6 characters)', r: 1, re: /^.{6,}$/, msg: 'Use at least 6 characters' };
// export const FST = { k: 'status', l: 'Account status', o: ['Active', 'Suspended'] };
// export const FN = { k: 'name', l: 'Full name', r: 1 };
// export const FP = { k: 'phone', l: 'Phone', r: 1, re: /^0[5-7]\d{8}$/, msg: 'Valid Algerian mobile required, e.g. 0550123456' };
// export const FE = { k: 'email', l: 'Email', r: 1, t: 'email', re: /^\S+@\S+\.\S+$/, msg: 'Enter a valid email address' };


/* ---------- dates & helpers ---------- */
export const pad = n => String(n).padStart(2, '0');
export const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
export const hhmm = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
export const stamp = () => today() + ' ' + hhmm();
export const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
export const age = d => Math.floor((Date.now() - new Date(d)) / 31557600000);
export const initials = n => String(n || '').replace(/^Dr\.?\s+/, '').split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
export const fmt = s => s ? s.split('T').join(' ').slice(0, 16) : '';

// Converts a backend date (YYYY-MM-DD or UTC timestamp) to the LOCAL day YYYY-MM-DD
export const localDate = v => {
  if (!v) return '';
  const s = String(v);
  if (s.length <= 10) return s;               // already YYYY-MM-DD
  const d = new Date(s);                      // UTC timestamp → local day
  return isNaN(d) ? s.slice(0, 10) : d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
};
export const safeDateStr = s => localDate(s);

export const byDate = (a, b) => {
  const d1 = safeDateStr(a.issued_date || a.date || '');
  const d2 = safeDateStr(b.issued_date || b.date || '');
  if (d2 !== d1) return d2.localeCompare(d1);
  return String(b.id || '').localeCompare(String(a.id || ''));
};
export const tally = a => { const m = {}; a.forEach(x => m[x] = (m[x] || 0) + 1); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
export const allergyHit = (p, name) => p.allergies?.find(a => {
  a = a.toLowerCase(); const n = (name || '').toLowerCase();
  return n && (n.includes(a) || a.includes(n) || (a === 'penicillin' && /amoxicillin|ampicillin/.test(n)));
});

/* ---------- normalizers (backend → frontend) ---------- */
export function normPatient(p) {
  if (!p) return p;
  return {
    ...p,
    registered_at: p.registered_at || p.registered || null,
    height_cm: p.height_cm ?? p.height ?? null,
    weight_kg: p.weight_kg ?? p.weight ?? null,
    em_name: p.em_name || p.emName || '',
    em_rel: p.em_rel || p.emRel || '',
    em_phone: p.em_phone || p.emPhone || '',
    allergies: Array.isArray(p.allergies) ? p.allergies : (p.allergies ? [p.allergies] : []),
    chronic: Array.isArray(p.chronic) ? p.chronic : (p.chronic ? [p.chronic] : []),
    history: Array.isArray(p.history) ? p.history : (p.history ? [p.history] : []),
    meds: Array.isArray(p.meds) ? p.meds : (p.meds ? [p.meds] : [])
  };
}
export function normDoctor(d) { if (!d) return d; return { ...d, created_at: d.created_at || d.created || null, status: d.status || 'Active' }; }
export function normPharmacy(p) { if (!p) return p; return { ...p, created_at: p.created_at || p.created || null, status: p.status || 'Active' }; }
export function normRx(r) {
  if (!r) return r;
  let items = r.items;
  if (typeof items === 'string') { try { items = JSON.parse(items); } catch (e) { items = []; } }
  if (!Array.isArray(items)) items = [];
  return {
    ...r, items,
    issued_date: localDate(r.issued_date),
    issued_time: r.issued_time || (r.issued_date && String(r.issued_date).length > 10 ? String(r.issued_date).slice(11, 16) : ''),
    valid_until: localDate(r.valid_until),
    dispensed_at: r.dispensed_at || null,
    status: r.status || 'Pending'
  };
}
export function normQueue(q) { if (!q) return q; return { ...q, created_at: q.created_at || q.created || null, accepted_at: q.accepted_at || null }; }
export function normActivity(a) { if (!a) return a; return { ...a, created_at: a.created_at || a.at || null }; }

/* ---------- constants ---------- */
export const WILAYAS = ['Alger', 'Sétif', 'Constantine', 'Oran', 'Bordj Bou Arréridj', 'Blida', 'Batna', 'Tizi Ouzou', 'Annaba', 'Tlemcen'];
export const FREQ = ['Once daily', 'Twice daily', 'Three times daily', 'Every 6 hours', 'Every 8 hours', 'As needed', 'At bedtime'];
export const DUR = ['3 days', '5 days', '7 days', '10 days', '14 days', '30 days', '60 days', '90 days'];
export const ROLES = ['admin', 'doctor', 'reception', 'pharmacy', 'patient'];
export const NAV = {
  admin: [['dash', 'grid'], ['patients', 'users'], ['doctors', 'user'], ['pharmacies', 'store'], ['rx', 'doc']],
  doctor: [['dash', 'grid'], ['queue', 'inbox'], ['patients', 'users'], ['rx', 'doc'], ['history', 'pulse']],
  pharmacy: [['dash', 'grid'], ['lookup', 'search'], ['history', 'pulse']],
  patient: [['dash', 'grid'], ['rx', 'doc'], ['myhealth', 'user']],
  reception: [['dash', 'grid']]
};
export const NL = { dash: 'dashboard', patient: 'patients', patients: 'patients', doctors: 'doctors', pharmacies: 'pharmacies', rx: 'prescriptions', lookup: 'lookup', history: 'history', lang: 'languageSettings', queue: 'doctorQueue', myhealth: 'myHealthFile' };
export const RD = { admin: 'users', doctor: 'user', pharmacy: 'store', patient: 'doc', reception: 'inbox' };

// Medication catalog (name, form, dose, freq, duration, class)
export const MEDS = [
  ['Amoxicillin 500mg', 'Capsule', '500 mg', 'Three times daily', '7 days', 'Antibiotic'],
  ['Paracetamol 500mg', 'Tablet', '500 mg', 'Every 6 hours as needed', '5 days', 'Analgesic'],
  ['Ibuprofen 400mg', 'Tablet', '400 mg', 'Twice daily with food', '5 days', 'NSAID'],
  ['Metformin 850mg', 'Tablet', '850 mg', 'Twice daily with meals', '30 days', 'Antidiabetic'],
  ['Amlodipine 5mg', 'Tablet', '5 mg', 'Once daily', '30 days', 'Antihypertensive'],
  ['Omeprazole 20mg', 'Capsule', '20 mg', 'Once daily before breakfast', '14 days', 'PPI'],
  ['Azithromycin 500mg', 'Tablet', '500 mg', 'Once daily', '3 days', 'Antibiotic'],
  ['Salbutamol inhaler', 'Inhaler', '2 puffs', 'As needed', '30 days', 'Bronchodilator'],
  ['Cetirizine 10mg', 'Tablet', '10 mg', 'Once daily', '7 days', 'Antihistamine'],
  ['Atorvastatin 20mg', 'Tablet', '20 mg', 'Once daily at night', '30 days', 'Statin'],
  ['Losartan 50mg', 'Tablet', '50 mg', 'Once daily', '30 days', 'ARB'],
  ['Dexamethasone 0.5mg', 'Tablet', '0.5 mg', 'Twice daily', '5 days', 'Corticosteroid'],
  ['Ciprofloxacin 500mg', 'Tablet', '500 mg', 'Twice daily', '7 days', 'Antibiotic'],
  ['Insulin glargine', 'Injection', 'As prescribed', 'Once daily', '30 days', 'Antidiabetic'],
  ['Furosemide 40mg', 'Tablet', '40 mg', 'Once daily in morning', '14 days', 'Diuretic']
];

/* ---------- shared form field definitions ---------- */
export const WF = { k: 'wilaya', l: 'Wilaya', o: WILAYAS };
export const FPW = { k: 'password', l: 'Password (min. 6 characters)', r: 1, re: /^.{6,}$/, msg: 'Use at least 6 characters' };
export const FST = { k: 'status', l: 'Account status', o: ['Active', 'Suspended'] };
export const FN = { k: 'name', l: 'Full name', r: 1 };
export const FP = { k: 'phone', l: 'Phone', r: 1, re: /^0[5-7]\d{8}$/, msg: 'Valid Algerian mobile required, e.g. 0550123456' };
export const FE = { k: 'email', l: 'Email', r: 1, t: 'email', re: /^\S+@\S+\.\S+$/, msg: 'Enter a valid email address' };