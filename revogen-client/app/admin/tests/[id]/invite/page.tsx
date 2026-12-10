'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, errorMessages, SECURITY_META } from '@/components/recruiter/lib';
import InviteWorkspace, { type InviteRow } from '@/components/recruiter/Invite';
import { ErrorList, SaIcon, useToast } from '@/components/super-admin/ui';

interface Inv { id: string; email: string; status: string; createdAt: string; score: number | null }
interface TestInfo { id: string; title: string; duration: number; securityLevel: string; questions: unknown[] }

export default function McqInvitePage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const [test, setTest] = useState<TestInfo | null>(null);
  const [rows, setRows] = useState<InviteRow[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const loadInvites = useCallback(async () => {
    const list = await api<Inv[]>(`/tests/${id}/invitations`);
    setRows(list.map((i) => ({ id: i.id, email: i.email, status: i.status === 'COMPLETED' ? 'COMPLETED' : 'PENDING', invitedAt: i.createdAt, score: i.score, removable: i.status !== 'COMPLETED' })));
  }, [id]);

  useEffect(() => {
    const run = async () => {
      try {
        const [t] = await Promise.all([api<TestInfo>(`/tests/${id}/manage`), loadInvites()]);
        setTest(t);
      } catch (e) {
        setErrors(errorMessages(e));
      }
    };
    run();
  }, [id, loadInvites]);

  if (errors.length) return <div><Link href="/admin/tests" className="sa-crumb"><SaIcon name="back" size={14} />Tests</Link><ErrorList errors={errors} /></div>;

  const sec = SECURITY_META[test?.securityLevel ?? 'BASIC'] ?? SECURITY_META.BASIC;

  return (
    <InviteWorkspace
      header={
        <>
          <Link href={`/admin/tests/${id}/questions`} className="sa-crumb"><SaIcon name="back" size={14} />{test?.title ?? 'Test'}</Link>
          <div className="sa-head">
            <div>
              <h1>Invite candidates</h1>
              <div className="chips" style={{ marginTop: 8 }}>
                <span className="chip indigo">MCQ</span>
                <span className={`chip ${sec.chip}`}>{sec.label} security</span>
                {test && <span className="chip">{test.questions.length} questions · {test.duration} min</span>}
              </div>
            </div>
          </div>
          {test && test.questions.length === 0 && (
            <div className="alert" style={{ marginBottom: 12 }}>This test has no questions yet, so candidates can&apos;t start it. <Link href={`/admin/tests/${id}/questions`} style={{ textDecoration: 'underline' }}>Add questions</Link>.</div>
          )}
        </>
      }
      rows={rows}
      resultsHref={`/admin/tests/${id}/results`}
      note="MCQ invites are free. Each candidate gets an email with the test details and a link, and can take the test once."
      onInvite={async (emails) => {
        try {
          const r = await api<{ count: number; emailed?: number; emailFailed?: string[] }>(`/tests/${id}/invite`, { method: 'POST', body: { emails } });
          toast(`Invited ${r.count} candidate${r.count === 1 ? '' : 's'} · ${r.emailed ?? r.count} email${(r.emailed ?? r.count) === 1 ? '' : 's'} sent.`);
          if (r.emailFailed?.length) {
            toast(`Couldn't email ${r.emailFailed.join(', ')}. They're invited and will see the test after signing in.`, 'bad');
          }
          await loadInvites();
          return [];
        } catch (e) {
          return errorMessages(e);
        }
      }}
      onRemove={async (row) => {
        try {
          await api(`/tests/${id}/invitations/${row.id}`, { method: 'DELETE' });
          toast('Invitation removed.');
          await loadInvites();
        } catch (e) {
          toast(errorMessages(e).join(' '), 'bad');
        }
      }}
    />
  );
}
