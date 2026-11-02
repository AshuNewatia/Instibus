'use client';
import { useState } from 'react';
import { useResource } from '../lib/useResource';
import { projectTables } from '../lib/tables';

export default function ProjectData() {
  const [label, setLabel] = useState('Trips');
  const [page, setPage] = useState(1);
  const { data, error, loading } = useResource('/api/records?' + new URLSearchParams({ table: label, page }));
  return (
    <section className="mx-auto max-w-7xl p-5 md:py-10">
      <h1 className="mb-2 text-3xl font-black">Project data</h1>
      <p className="mb-5 text-slate-600">Browse the 11 PostgreSQL tables in this local demo.</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {projectTables.map(([name]) => <button key={name} aria-pressed={label === name}
          className={'rounded-lg border px-3 py-2 text-sm font-semibold ' + (label === name ? 'bg-yellow-400' : 'bg-white')}
          onClick={() => { setLabel(name); setPage(1); }}>{name}</button>)}
      </div>
      <div className="rounded-2xl border border-yellow-200 bg-white p-4">
        <h2 className="mb-3 text-lg font-bold">{projectTables.find(([name]) => name === label)[1]}</h2>
        {loading && <p>Loading records…</p>}
        {error && <p role="alert">{error}</p>}
        {data && <>
          <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-sm">
            <thead className="bg-yellow-50"><tr>{data.columns.map(col => <th key={col} className="p-3">{col}</th>)}</tr></thead>
            <tbody>{data.rows.map((row, index) => <tr key={index} className="border-t">
              {data.columns.map(col => <td key={col} className="whitespace-nowrap p-3">{String(row[col] ?? '—')}</td>)}
            </tr>)}</tbody>
          </table></div>
          {!data.rows.length && <p className="p-3">No records in this table yet.</p>}
          <div className="mt-4 flex items-center gap-4 text-sm">
            <button disabled={page === 1} className="disabled:opacity-40" onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page}</span>
            <button disabled={!data.hasMore} className="disabled:opacity-40" onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>}
      </div>
    </section>
  );
}
