'use client';

// Revo Credits: shared types and the transaction table.
import { Fragment, useState } from 'react';
import { fmtDateTime } from './lib';
import { SaIcon } from '@/components/super-admin/ui';

export interface Tx {
  id: string; type: string; credits: number; balanceAfter: number; description: string;
  referenceId?: string | null; metadata?: Record<string, unknown> | null; createdAt: string;
}
export interface History { items: Tx[]; total: number; page: number; limit: number; totalPages: number }

export const TX_META: Record<string, { label: string; chip: string; icon: string }> = {
  BONUS: { label: 'Bonus', chip: 'lime', icon: 'bolt' },
  PURCHASE: { label: 'Purchase', chip: 'indigo', icon: 'coin' },
  USAGE: { label: 'Used', chip: 'rose', icon: 'mail' },
  ADMIN: { label: 'Adjustment', chip: 'amber', icon: 'shield' },
  REFUND: { label: 'Refund', chip: 'sky', icon: 'refresh' },
};

const META_LABEL: Record<string, string> = { codingTestId: 'Coding test', securityLevel: 'Security', candidateCount: 'Candidates', candidateEmail: 'Candidate', reason: 'Reason', source: 'Source', by: 'By' };

export function TxTable({ items, compact }: { items: Tx[]; compact?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="sa-table-wrap">
      <table className="sa-table">
        <thead><tr><th>Transaction</th><th>Type</th><th className="num-col">Change</th><th className="num-col">Balance</th>{!compact && <th>When</th>}</tr></thead>
        <tbody>
          {items.map((t) => {
            const m = TX_META[t.type] ?? { label: t.type, chip: '', icon: 'list' };
            const meta = Object.entries(t.metadata ?? {}).filter(([, v]) => v !== null && v !== '' && typeof v !== 'object');
            const isOpen = open === t.id;
            return (
              <tr key={t.id} onClick={() => meta.length && setOpen(isOpen ? null : t.id)} style={{ cursor: meta.length ? 'pointer' : undefined, verticalAlign: 'top' }}>
                <td>
                  <div className="sa-cell-user">
                    <span className={`ico ${m.chip === 'rose' ? 'rose' : m.chip === 'lime' ? 'lime' : m.chip === 'amber' ? 'amber' : m.chip === 'sky' ? 'sky' : 'indigo'}`} style={{ width: 32, height: 32 }}><SaIcon name={m.icon} size={15} /></span>
                    <div style={{ minWidth: 0 }}>
                      <p className="t1" style={{ fontWeight: 500, whiteSpace: 'normal' }}>{t.description}</p>
                      {compact && <p className="t2" style={{ margin: 0 }}>{fmtDateTime(t.createdAt)}</p>}
                      {isOpen && (
                        <dl className="sa-kv" style={{ marginTop: 8, gridTemplateColumns: '110px 1fr', fontSize: 12.5 }}>
                          {meta.map(([k, v]) => <Fragment key={k}><dt>{META_LABEL[k] ?? k}</dt><dd className={k.endsWith('Id') ? 'mono' : undefined}>{String(v)}</dd></Fragment>)}
                        </dl>
                      )}
                    </div>
                  </div>
                </td>
                <td><span className={`chip ${m.chip}`}>{m.label}</span></td>
                <td className="num-col" style={{ fontWeight: 600, color: t.credits >= 0 ? 'var(--green)' : 'var(--rose)' }}>{t.credits > 0 ? '+' : ''}{t.credits}</td>
                <td className="num-col">{t.balanceAfter}</td>
                {!compact && <td className="t2" style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(t.createdAt)}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
