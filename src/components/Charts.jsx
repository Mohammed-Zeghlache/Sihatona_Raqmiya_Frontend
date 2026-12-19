import React from 'react';
import { Empty } from './UI';

export function Bars({ e, n, cm }) {
  e = e.slice(0, n);
  const mx = Math.max(1, ...e.map(x => x[1]));
  return e.length ? (
    <div className="bars">
      {e.map(([k, v]) => (
        <div className="br" key={k}>
          <span title={k}>{k}</span>
          <div className="bt"><i style={{ width: (v / mx * 100) + '%', ...(cm && cm[k] ? { background: cm[k] } : {}) }} /></div>
          <b>{v}</b>
        </div>
      ))}
    </div>
  ) : <Empty m="No data" />;
}

export function MonthColumns({ mo }) {
  const mx = Math.max(1, ...mo.map(m => m[1]));
  return (
    <div className="cols">
      {mo.map(([m, v]) => (
        <div className="col" key={m}><b>{v}</b><div className="cb"><i style={{ height: (v / mx * 100) + '%' }} /></div><span>{m}</span></div>
      ))}
    </div>
  );
}
