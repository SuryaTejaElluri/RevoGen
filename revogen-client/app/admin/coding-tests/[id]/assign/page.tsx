'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, errorMessages, SECURITY_META } from '@/components/recruiter/lib';
import InviteWorkspace, { type InviteRow } from '@/components/recruiter/Invite';
import { useCredits } from '@/components/recruiter/Shell';
import { ErrorList, SaIcon, useToast } from '@/components/super-admin/ui';

interface Inv {
  id: string; candidateEmail: string; status: string; invitedAt: string; createdAt: string;
  attemptStatus?: string | null; attemptId?: string | null; attemptPercentage?: number | null;
}
interface Assessment { id: string; title: string; duration: number; securityLevel: string; questions: unknown[] }

const COST: Record<string, number> = { BASIC: 5, PRO: 10 };

/** The real state of an invite: an attempt's status wins over the invitation's own. */
const resolve = (i: Inv) => {
  const a = (i.attemptStatus ?? '').toUpperCase();
  if (a === 'COMPLETED') return 'COMPLETED';
  if (a === 'IN_PROGRESS') return 'IN_PROGRESS';
  if (i.attemptId || i.status?.toUpperCase() === 'ACCEPTED') return 'ACCEPTED';
  if (i.status?.toUpperCase() === 'EXPIRED') return 'EXPIRED';
  return 'PENDING';
};

export default function CodingAssignPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const { balance, refresh } = useCredits();
  const [test, setTest] = useState<Assessment | null>(null);
  const [rows, setRows] = useState<InviteRow[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const loadInvites = useCallback(async () => {
    const list = await api<Inv[]>(`/coding-tests/${id}/invitations`);
    setRows(list.map((i) => ({
      id: i.id, email: i.candidateEmail, status: resolve(i), invitedAt: i.invitedAt ?? i.createdAt,
      score: i.attemptPercentage ?? null, removable: resolve(i) === 'PENDING',
    })));
  }, [id]);

  useEffect(() => {
    const run = async () => {
      try {
        const [t] = await Promise.all([api<Assessment>(`/coding-tests/${id}`), loadInvites()]);
        setTest(t);
      } catch (e) {
        setErrors(errorMessages(e));
      }
    };
    run();
  }, [id, loadInvites]);

  if (errors.length) return <div><Link href="/admin/tests?type=coding" className="sa-crumb"><SaIcon name="back" size={14} />Tests</Link><ErrorList errors={errors} /></div>;

  const level = test?.securityLevel ?? 'BASIC';
  const sec = SECURITY_META[level] ?? SECURITY_META.BASIC;

  return (
    <InviteWorkspace
      header={
        <>
          <Link href={`/admin/coding-tests/${id}`} className="sa-crumb"><SaIcon name="back" size={14} />{test?.title ?? 'Coding test'}</Link>
          <div className="sa-head">
            <div>
              <h1>Invite candidates</h1>
              <div className="chips" style={{ marginTop: 8 }}>
                <span className="chip sky">Coding</span>
                <span className={`chip ${sec.chip}`}>{sec.label} security</span>
                {test && <span className="chip">{test.questions.length} problem{test.questions.length === 1 ? '' : 's'} · {test.duration} min</span>}
              </div>
            </div>
          </div>
        </>
      }
      rows={rows}
      cost={COST[level] ?? 5}
      balance={balance}
      resultsHref={`/admin/coding-tests/${id}/results`}
      note={<>Each new candidate costs {COST[level] ?? 5} credits ({sec.label}). Re-inviting someone is free. Candidates get an email with the test link.</>}
      onInvite={async (emails) => {
        // One at a time so the credit balance and invite checks stay exact.
        const failures: string[] = [];
        const notEmailed: string[] = [];
        let ok = 0;
        for (const candidateEmail of emails) {
          try {
            const r = await api<{ emailSent?: boolean }>(`/coding-tests/${id}/invite`, { method: 'POST', body: { candidateEmail } });
            if (r?.emailSent === false) notEmailed.push(candidateEmail);
            ok++;
          } catch (e) {
            const msg = errorMessages(e).join(' ');
            failures.push(`${candidateEmail}: ${msg}`);
            if (/credit|limit/i.test(msg)) break; // the rest would fail the same way
          }
        }
        if (ok) toast(`Invited ${ok} candidate${ok === 1 ? '' : 's'} · ${ok - notEmailed.length} email${ok - notEmailed.length === 1 ? '' : 's'} sent.`);
        if (notEmailed.length) toast(`Couldn't email ${notEmailed.join(', ')}. They're invited and will see the test after signing in.`, 'bad');
        refresh();
        await loadInvites();
        return failures;
      }}
      onRemove={async (row) => {
        try {
          await api(`/coding-tests/${id}/invitations/${row.id}`, { method: 'DELETE' });
          toast('Invitation removed.');
          await loadInvites();
        } catch (e) {
          toast(errorMessages(e).join(' '), 'bad');
        }
      }}
    />
  );
}
