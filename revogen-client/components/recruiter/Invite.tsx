'use client';

// Shared invite workspace for MCQ and coding tests: email chips with validation,
// optional credit estimate, and the invitation list with status filters.
import { useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { fmtDate, pct, scoreTone } from './lib';
import { Confirm, Empty, ErrorList, SaIcon, SearchBox } from '@/components/super-admin/ui';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const split = (s: string) => s.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean);

export interface InviteRow {
  id: string;
  email: string;
  /** PENDING | ACCEPTED | IN_PROGRESS | COMPLETED | EXPIRED */
  status: string;
  invitedAt: string;
  score?: number | null;
  removable?: boolean;
}

export function EmailChips({ value, onChange, existing, max = 200 }: {
  value: string[]; onChange: (v: string[]) => void; existing: Set<string>; max?: number;
}) {
  const [draft, setDraft] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const add = (raw: string) => {
    const next = [...value];
    split(raw).forEach((e) => { if (!next.includes(e) && next.length < max) next.push(e); });
    onChange(next);
    setDraft('');
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (['Enter', ',', ' ', 'Tab', ';'].includes(e.key) && draft.trim()) { e.preventDefault(); add(draft); }
    else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
  };
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (/[\s,;]/.test(text)) { e.preventDefault(); add(draft + text); }
  };
  return (
    <div className="rc-emails" onClick={() => input.current?.focus()}>
      {value.map((e) => {
        const bad = !EMAIL.test(e);
        const dup = existing.has(e);
        return (
          <span key={e} className={`chip${bad ? ' bad' : dup ? ' amber' : ''}`} title={bad ? 'Not a valid email' : dup ? 'Already invited' : undefined}>
            {e}{dup && !bad && ' · invited'}
            <button type="button" aria-label={`Remove ${e}`} onClick={(ev) => { ev.stopPropagation(); onChange(value.filter((x) => x !== e)); }}><SaIcon name="x" size={12} /></button>
          </span>
        );
      })}
      <input ref={input} value={draft} onKeyDown={onKey} onPaste={onPaste} onBlur={() => draft.trim() && add(draft)}
        onChange={(e) => {
          // Turn everything before the last separator into chips (works for typing, IME and autofill alike).
          const v = e.target.value;
          const cut = Math.max(v.lastIndexOf(','), v.lastIndexOf(';'), v.lastIndexOf(' '), v.lastIndexOf('\n'));
          if (cut >= 0) {
            const done = v.slice(0, cut);
            const next = [...value];
            split(done).forEach((x) => { if (!next.includes(x) && next.length < max) next.push(x); });
            if (next.length !== value.length) onChange(next);
            setDraft(v.slice(cut + 1));
          } else setDraft(v);
        }}
        placeholder={value.length ? 'Add more…' : 'name@company.com — paste a list or press Enter after each'} aria-label="Candidate emails" />
    </div>
  );
}

type StatusFilter = 'all' | 'pending' | 'active' | 'completed';

export default function InviteWorkspace({ header, rows, onInvite, onRemove, cost, balance, resultsHref, note }: {
  header: ReactNode;
  rows: InviteRow[] | null;
  /** Sends the invites; returns per-email failures (empty when all succeeded). */
  onInvite: (emails: string[]) => Promise<string[]>;
  onRemove?: (row: InviteRow) => Promise<void>;
  /** Credits per new candidate (coding tests); undefined = free. */
  cost?: number;
  balance?: number | null;
  resultsHref: string;
  note?: ReactNode;
}) {
  const [emails, setEmails] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [sent, setSent] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [removing, setRemoving] = useState<InviteRow | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const existing = useMemo(() => new Set((rows ?? []).map((r) => r.email.toLowerCase())), [rows]);
  const valid = emails.filter((e) => EMAIL.test(e));
  const invalid = emails.length - valid.length;
  const fresh = valid.filter((e) => !existing.has(e));
  const needed = cost ? fresh.length * cost : 0;
  const short = cost !== undefined && balance !== null && balance !== undefined && needed > balance;

  const send = async () => {
    if (!valid.length || short) return;
    setBusy(true);
    setErrors([]);
    setSent(null);
    try {
      const failures = await onInvite(valid);
      if (failures.length) {
        setErrors(failures);
        setEmails(emails.filter((e) => failures.some((f) => f.startsWith(e)) || !EMAIL.test(e)));
      } else {
        setEmails([]);
      }
      setSent(valid.length - failures.length);
    } finally {
      setBusy(false);
    }
  };

  const bucket = (s: string): StatusFilter => (s === 'COMPLETED' ? 'completed' : s === 'IN_PROGRESS' || s === 'ACCEPTED' ? 'active' : 'pending');
  const counts = useMemo(() => {
    const c = { all: 0, pending: 0, active: 0, completed: 0 };
    (rows ?? []).forEach((r) => { c.all++; c[bucket(r.status)]++; });
    return c;
  }, [rows]);
  const shown = (rows ?? []).filter((r) => (filter === 'all' || bucket(r.status) === filter) && r.email.includes(search.trim().toLowerCase()));

  const label = (s: string) => ({ COMPLETED: ['green', 'Completed'], IN_PROGRESS: ['indigo', 'In progress'], ACCEPTED: ['sky', 'Joined'], EXPIRED: ['rose', 'Expired'] } as Record<string, string[]>)[s] ?? ['amber', 'Not started'];

  return (
    <div className="fade">
      {header}
      <div className="sa-editor" style={{ gridTemplateColumns: 'minmax(0,1fr) 340px' }}>
        <div className="tile line">
          <div className="sa-tabs" role="tablist" aria-label="Filter invitations" style={{ marginTop: -6 }}>
            {([['all', 'All'], ['pending', 'Not started'], ['active', 'In progress'], ['completed', 'Completed']] as [StatusFilter, string][]).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}<span className="chip">{counts[k]}</span></button>
            ))}
          </div>
          <div className="sa-toolbar">
            <SearchBox value={search} onChange={setSearch} placeholder="Search by email" label="Search invitations" />
            <span className="grow" />
            <Link href={resultsHref} className="btn sm"><SaIcon name="chart" size={14} />Results</Link>
          </div>
          {!rows ? <div className="sa-loading"><span className="spin" />Loading invitations…</div> : rows.length === 0 ? (
            <Empty icon="mail" title="No one invited yet">Add candidate emails on the right. They see the test in their dashboard when they sign in with that email, even if they sign up later.</Empty>
          ) : shown.length === 0 ? <Empty title="No invitations match">Try another filter.</Empty> : (
            <div className="sa-table-wrap">
              <table className="sa-table">
                <thead><tr><th>Candidate</th><th>Status</th><th>Score</th><th>Invited</th><th className="act-col"><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {shown.map((r) => {
                    const [chip, text] = label(r.status);
                    return (
                      <tr key={r.id}>
                        <td><div className="sa-cell-user"><span className="avatar">{r.email[0]?.toUpperCase()}</span><span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.email}</span></div></td>
                        <td><span className={`chip dot ${chip}`}>{text}</span></td>
                        <td>{r.status === 'COMPLETED' && r.score != null ? <b style={{ color: scoreTone(r.score), fontVariantNumeric: 'tabular-nums' }}>{pct(r.score)}</b> : <span className="t2">—</span>}</td>
                        <td className="t2" style={{ whiteSpace: 'nowrap' }}>{fmtDate(r.invitedAt)}</td>
                        <td className="act-col">
                          {onRemove && r.removable !== false && (
                            <button className="sa-icon-btn danger" aria-label={`Remove invitation for ${r.email}`} title="Remove invitation" onClick={() => setRemoving(r)}><SaIcon name="trash" size={15} /></button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="sa-aside">
          <div className="tile line">
            <div className="tile-h"><h2>Invite candidates</h2></div>
            <EmailChips value={emails} onChange={(v) => { setEmails(v); setSent(null); }} existing={existing} />
            <div className="t2" style={{ marginTop: 8 }}>
              {valid.length} ready{invalid ? <span style={{ color: 'var(--rose)' }}> · {invalid} invalid</span> : ''}{valid.length - fresh.length ? ` · ${valid.length - fresh.length} already invited (free to resend)` : ''}
            </div>
            {cost !== undefined && (
              <div className={`rc-stat`} style={{ marginTop: 12, background: short ? 'var(--rose-bg)' : undefined }}>
                <p className="t2">{fresh.length} new × {cost} credits</p>
                <b style={{ color: short ? 'var(--rose)' : undefined }}>{needed} credits</b>
                <p className="t2">Balance {balance ?? '–'}{balance != null ? ` → ${balance - needed}` : ''}</p>
                {short && <Link href="/admin/credits/packs" className="btn sm lime" style={{ marginTop: 8 }}>Buy credits</Link>}
              </div>
            )}
            {sent !== null && sent > 0 && <div className="alert ok" style={{ marginTop: 12 }}>Invited {sent} candidate{sent === 1 ? '' : 's'}.</div>}
            <ErrorList errors={errors} />
            <button className="btn dark block" style={{ marginTop: 12 }} onClick={send} disabled={busy || !valid.length || short}>
              {busy && <span className="spin" />}{valid.length ? `Invite ${valid.length} candidate${valid.length === 1 ? '' : 's'}` : 'Invite candidates'}
            </button>
            {note && <div className="t2" style={{ marginTop: 10 }}>{note}</div>}
          </div>
        </aside>
      </div>

      {removing && onRemove && (
        <Confirm title="Remove this invitation?" tone="danger" action="Remove" busy={removeBusy}
          body={<><p><b>{removing.email}</b> will no longer see this test.</p>{cost !== undefined && <p className="t2">Credits spent on this invitation aren&apos;t refunded.</p>}</>}
          onConfirm={async () => { setRemoveBusy(true); try { await onRemove(removing); setRemoving(null); } finally { setRemoveBusy(false); } }}
          onClose={() => setRemoving(null)} />
      )}
    </div>
  );
}
