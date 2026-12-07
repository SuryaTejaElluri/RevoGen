'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, errorMessages } from '@/components/recruiter/lib';
import { TX_META, TxTable, type History } from '@/components/recruiter/credits';
import { downloadCsv } from '@/components/recruiter/integrity';
import { Empty, ErrorList, Loading, Pagination, SaIcon, SearchBox } from '@/components/super-admin/ui';

export default function CreditHistoryPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<History | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    api<History>(`/credits/history?page=${page}&limit=20`, { signal: ctrl.signal })
      .then((d) => { setData(d); setErrors([]); })
      .catch((e) => { if ((e as Error)?.name !== 'AbortError') setErrors(errorMessages(e)); });
    return () => ctrl.abort();
  }, [page]);

  const items = (data?.items ?? []).filter((t) => (!type || t.type === type) && t.description.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="fade">
      <Link href="/admin/credits" className="sa-crumb"><SaIcon name="back" size={14} />Revo Credits</Link>
      <div className="sa-head">
        <div>
          <h1>Transaction history</h1>
          <p>Every credit added or spent on your account. Click a row for details.</p>
        </div>
        <div className="act">
          <button className="btn" disabled={!items.length} onClick={() => downloadCsv(`credits-page-${page}.csv`, [
            ['Date', 'Type', 'Description', 'Change', 'Balance after'],
            ...items.map((t) => [new Date(t.createdAt).toISOString(), TX_META[t.type]?.label ?? t.type, t.description, t.credits, t.balanceAfter]),
          ])}><SaIcon name="upload" size={16} />Export page</button>
        </div>
      </div>
      <div className="tile line">
        <div className="sa-toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Search descriptions" label="Search transactions" />
          <select className="input" value={type} onChange={(e) => setType(e.target.value)} aria-label="Transaction type">
            <option value="">All types</option>
            {Object.entries(TX_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <ErrorList errors={errors} />
        {!data && !errors.length ? <Loading /> : items.length === 0 ? (
          <Empty icon="coin" title={data?.total ? 'Nothing matches on this page' : 'No transactions yet'}>{data?.total ? 'Try another type or search, or go to another page.' : 'Credits you receive or spend will appear here.'}</Empty>
        ) : <TxTable items={items} />}
        {data && <Pagination page={data.page} pages={Math.max(1, data.totalPages)} total={data.total} onPage={setPage} />}
      </div>
    </div>
  );
}
