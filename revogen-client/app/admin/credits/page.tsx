'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, errorMessages } from '@/components/recruiter/lib';
import { TxTable, type History } from '@/components/recruiter/credits';
import { useCredits } from '@/components/recruiter/Shell';
import { Empty, ErrorList, Loading, SaIcon } from '@/components/super-admin/ui';

export default function CreditsPage() {
  const { balance } = useCredits();
  const [history, setHistory] = useState<History | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    api<History>('/credits/history?page=1&limit=8').then(setHistory).catch((e) => setErrors(errorMessages(e)));
  }, []);

  const items = history?.items ?? [];
  const spent = items.filter((t) => t.credits < 0).reduce((n, t) => n - t.credits, 0);
  const added = items.filter((t) => t.credits > 0).reduce((n, t) => n + t.credits, 0);
  const basicLeft = balance != null ? Math.floor(balance / 5) : null;
  const proLeft = balance != null ? Math.floor(balance / 10) : null;

  return (
    <div className="fade">
      <div className="sa-head">
        <div>
          <h1>Revo Credits</h1>
          <p>Credits pay for coding test invites. MCQ invites are always free, and re-inviting a candidate never charges twice.</p>
        </div>
        <div className="act">
          <Link href="/admin/credits/estimate" className="btn"><SaIcon name="chart" size={16} />Estimate cost</Link>
          <Link href="/admin/credits/packs" className="btn dark"><SaIcon name="coin" size={16} />Buy credits</Link>
        </div>
      </div>

      <div className="grid sa-kpis">
        <div className="tile dark">
          <div className="lbl"><SaIcon name="coin" size={15} />Balance</div>
          <div className="num">{balance ?? '–'}<small>credits</small></div>
          <div className="sub">{balance != null && balance < 10 ? 'Running low — top up before your next invite' : 'Ready to use'}</div>
        </div>
        <div className="tile indigo"><div className="lbl"><SaIcon name="code" size={15} />Basic invites left</div><div className="num">{basicLeft ?? '–'}</div><div className="sub">at 5 credits each</div></div>
        <div className="tile lime"><div className="lbl"><SaIcon name="shield" size={15} />Pro invites left</div><div className="num">{proLeft ?? '–'}</div><div className="sub">at 10 credits each</div></div>
        <div className="tile amber"><div className="lbl"><SaIcon name="chart" size={15} />Recent activity</div><div className="num">−{spent}</div><div className="sub">spent · +{added} added (last {items.length})</div></div>
      </div>

      <div className="tile line" style={{ marginTop: 12 }}>
        <div className="tile-h">
          <h2>Recent transactions</h2>
          {(history?.total ?? 0) > items.length && <Link href="/admin/credits/history" className="more t2">All {history?.total} →</Link>}
        </div>
        <ErrorList errors={errors} />
        {!history && !errors.length ? <Loading /> : items.length === 0 ? (
          <Empty icon="coin" title="No transactions yet">Your welcome bonus and any coding test invites will show up here.</Empty>
        ) : <TxTable items={items} compact />}
      </div>

      <div className="tile line" style={{ marginTop: 12 }}>
        <div className="tile-h"><h2>How credits work</h2></div>
        <div className="rc-stats">
          <div className="rc-stat"><p className="t2">Coding test · Basic</p><b>5 credits</b><p className="t2">per new candidate</p></div>
          <div className="rc-stat"><p className="t2">Coding test · Pro</p><b>10 credits</b><p className="t2">per new candidate</p></div>
          <div className="rc-stat"><p className="t2">MCQ tests</p><b>Free</b><p className="t2">any security level</p></div>
          <div className="rc-stat"><p className="t2">Re-inviting</p><b>Free</b><p className="t2">resends the email</p></div>
        </div>
      </div>
    </div>
  );
}
