'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, errorMessages, initials, pct, scoreTone, timeAgo } from '@/components/recruiter/lib';
import { useCredits, useMe } from '@/components/recruiter/Shell';
import { ErrorList, Loading, SaIcon } from '@/components/super-admin/ui';

interface McqStats {
  totalTests: number;
  totalAttempts: number;
  averageScore: string;
  completionRate: string;
  pendingInvitations: number;
  completedInvitations: number;
  recentAttempts: { id: string; percentage: number; createdAt: string; user: { name: string; email: string } | null; test: { title: string } | null }[];
}
interface CodingStats {
  totalCodingTests: number;
  totalCodingAttempts: number;
  avgCodingScore: string;
  pendingCodingInvites: number;
  completedCodingInvites: number;
  highRiskCount: number;
  recentAttempts: { id: string; candidateEmail: string; testTitle: string; status: string; percentage: number; createdAt: string }[];
}
interface Candidate { id: string; name: string; email: string; rankingScore: number }

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

export default function RecruiterDashboard() {
  const me = useMe();
  const { balance } = useCredits();
  const [mcq, setMcq] = useState<McqStats | null>(null);
  const [coding, setCoding] = useState<CodingStats | null>(null);
  const [leaders, setLeaders] = useState<Candidate[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const [m, c, l] = await Promise.allSettled([
      api<McqStats>('/tests/dashboard/stats'),
      api<CodingStats>('/coding-tests/dashboard/stats'),
      api<Candidate[]>('/users/my-leaderboard'),
    ]);
    if (m.status === 'fulfilled') setMcq(m.value);
    if (c.status === 'fulfilled') setCoding(c.value);
    if (l.status === 'fulfilled') setLeaders(Array.isArray(l.value) ? l.value.slice(0, 6) : []);
    const failed = [m, c].filter((r) => r.status === 'rejected') as PromiseRejectedResult[];
    setErrors(failed.length ? errorMessages(failed[0].reason) : []);
    setLoaded(true);
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  if (!loaded) return <Loading label="Loading your dashboard…" />;

  const totalTests = (mcq?.totalTests ?? 0) + (coding?.totalCodingTests ?? 0);
  const attempts = (mcq?.totalAttempts ?? 0) + (coding?.totalCodingAttempts ?? 0);
  const pending = (mcq?.pendingInvitations ?? 0) + (coding?.pendingCodingInvites ?? 0);
  const completed = (mcq?.completedInvitations ?? 0) + (coding?.completedCodingInvites ?? 0);
  const completion = completed + pending ? (completed / (completed + pending)) * 100 : 0;

  const activity = [
    ...(mcq?.recentAttempts ?? []).map((a) => ({
      id: a.id, kind: 'MCQ' as const, who: a.user?.name || a.user?.email || 'A candidate', what: a.test?.title ?? 'a test',
      done: true, score: a.percentage, at: a.createdAt,
    })),
    ...(coding?.recentAttempts ?? []).map((a) => ({
      id: a.id, kind: 'Coding' as const, who: a.candidateEmail, what: a.testTitle,
      done: a.status === 'COMPLETED', score: a.percentage, at: a.createdAt,
    })),
  ].sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 7);

  const name = me?.email.split('@')[0] ?? '';

  return (
    <div className="fade">
      <div className="sa-head">
        <div>
          <h1>{greeting()}{name ? `, ${name}` : ''}</h1>
          <p>Here&apos;s how your assessments are going.</p>
        </div>
        <div className="act">
          <Link href="/admin/tests/new" className="btn"><SaIcon name="list" size={16} />New MCQ test</Link>
          <Link href="/admin/coding-tests/create" className="btn dark"><SaIcon name="code" size={16} />New coding test</Link>
        </div>
      </div>

      <ErrorList errors={errors} />

      <div className="grid sa-kpis" style={{ marginTop: errors.length ? 12 : 0 }}>
        <Link href="/admin/tests" className="tile dark hov">
          <div className="lbl"><SaIcon name="list" size={15} />Your tests</div>
          <div className="num">{totalTests}</div>
          <div className="sub">{mcq?.totalTests ?? 0} MCQ · {coding?.totalCodingTests ?? 0} coding</div>
        </Link>
        <div className="tile indigo">
          <div className="lbl"><SaIcon name="users" size={15} />Attempts</div>
          <div className="num">{attempts}</div>
          <div className="sub">{mcq?.totalAttempts ?? 0} MCQ · {coding?.totalCodingAttempts ?? 0} coding</div>
        </div>
        <div className="tile lime">
          <div className="lbl"><SaIcon name="check" size={15} />Completion</div>
          <div className="num">{Math.round(completion)}<small>%</small></div>
          <div className="sub">{completed} of {completed + pending} invites completed</div>
        </div>
        <div className="tile amber">
          <div className="lbl"><SaIcon name="mail" size={15} />Waiting on</div>
          <div className="num">{pending}</div>
          <div className="sub">candidate{pending === 1 ? '' : 's'} yet to take a test</div>
        </div>
      </div>

      {(coding?.highRiskCount ?? 0) > 0 && (
        <Link href="/admin/tests?type=coding" className="alert" style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12 }}>
          <SaIcon name="alert" size={18} />
          <span style={{ flex: 1 }}><b>{coding!.highRiskCount}</b> coding attempt{coding!.highRiskCount === 1 ? '' : 's'} flagged as high risk (more than 3 integrity events). Review them in the results.</span>
          <SaIcon name="arrow" size={16} />
        </Link>
      )}

      <div className="grid sa-two">
        <div className="tile line">
          <div className="tile-h">
            <h2>Recent activity</h2>
            <Link href="/admin/tests" className="more t2">All tests →</Link>
          </div>
          {activity.length === 0 ? (
            <div className="empty" style={{ padding: '28px 10px' }}>
              <span className="ico indigo"><SaIcon name="bolt" size={22} /></span>
              <b>No attempts yet</b>
              Invite candidates to a test and their results show up here.
            </div>
          ) : (
            <div className="rows">
              {activity.map((a) => (
                <div key={`${a.kind}-${a.id}`} className="row">
                  <span className={`ico ${a.kind === 'MCQ' ? 'indigo' : 'sky'}`}><SaIcon name={a.kind === 'MCQ' ? 'list' : 'code'} size={17} /></span>
                  <div className="grow">
                    <p className="t1">{a.who}</p>
                    <p className="t2">{a.done ? 'Completed' : 'Started'} “{a.what}” · {timeAgo(a.at)}</p>
                  </div>
                  {a.done ? <b style={{ color: scoreTone(a.score), fontVariantNumeric: 'tabular-nums' }}>{pct(a.score)}</b> : <span className="chip indigo">In progress</span>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="tile line">
          <div className="tile-h"><h2>Top candidates</h2><span className="t2">by average MCQ score</span></div>
          {leaders.length === 0 ? (
            <p className="t2">Candidates you invite appear here once they&apos;ve taken a test.</p>
          ) : (
            <div className="rows">
              {leaders.map((c, i) => (
                <div key={c.id} className="row">
                  <span className="rc-rank">{i + 1}</span>
                  <span className="avatar">{initials(c.name, c.email)}</span>
                  <div className="grow">
                    <p className="t1">{c.name || c.email}</p>
                    <p className="t2">{c.email}</p>
                  </div>
                  <div className="rc-score" style={{ minWidth: 110 }}>
                    <span className="bar"><i style={{ width: `${Math.min(100, c.rankingScore)}%`, background: scoreTone(c.rankingScore) }} /></span>
                    <b>{pct(c.rankingScore)}</b>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid sa-three">
        <div className="tile line">
          <div className="tile-h"><h2>MCQ tests</h2><span className="ico indigo" style={{ width: 32, height: 32 }}><SaIcon name="list" size={16} /></span></div>
          <div className="rc-stats">
            <div className="rc-stat"><p className="t2">Average score</p><b>{pct(mcq?.averageScore)}</b></div>
            <div className="rc-stat"><p className="t2">Completion</p><b>{pct(mcq?.completionRate)}</b></div>
          </div>
          <Link href="/admin/tests?type=mcq" className="btn block" style={{ marginTop: 12 }}>Manage MCQ tests</Link>
        </div>
        <div className="tile line">
          <div className="tile-h"><h2>Coding tests</h2><span className="ico sky" style={{ width: 32, height: 32 }}><SaIcon name="code" size={16} /></span></div>
          <div className="rc-stats">
            <div className="rc-stat"><p className="t2">Average score</p><b>{pct(coding?.avgCodingScore)}</b></div>
            <div className="rc-stat"><p className="t2">High risk</p><b style={{ color: (coding?.highRiskCount ?? 0) ? 'var(--rose)' : undefined }}>{coding?.highRiskCount ?? 0}</b></div>
          </div>
          <Link href="/admin/tests?type=coding" className="btn block" style={{ marginTop: 12 }}>Manage coding tests</Link>
        </div>
        <div className="tile dark">
          <div className="lbl"><SaIcon name="coin" size={15} />Revo Credits</div>
          <div className="num">{balance ?? '–'}</div>
          <div className="sub">Coding invites: 5 credits (Basic) · 10 credits (Pro). MCQ invites are free.</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            <Link href="/admin/credits/packs" className="btn lime sm">Buy credits</Link>
            <Link href="/admin/credits/estimate" className="btn sm" style={{ background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.25)' }}>Estimate cost</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
