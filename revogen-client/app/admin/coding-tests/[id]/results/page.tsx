'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, errorMessages, fmtDateTime, fmtDuration, pct, scoreTone, SECURITY_META } from '@/components/recruiter/lib';
import { downloadCsv, eventLabel, eventSeverity, riskChip } from '@/components/recruiter/integrity';
import { Empty, ErrorList, Loading, SaIcon, SearchBox, useToast } from '@/components/super-admin/ui';

interface Result {
  id: string; candidateEmail: string; status: string;
  totalScore: number; percentage: number; completedQuestions: number; totalQuestions: number;
  submittedAt: string | null; startedAt: string; riskScore: number; suspicionLevel: string;
  totalSecurityEvents: number; securityEventCounts: Record<string, number | undefined>;
}
interface SecurityEvent { id: string; eventType: string; details: Record<string, unknown> | null; timestamp: string; screenshotUrl?: string | null }
interface Report {
  attemptId: string; candidateEmail: string; candidateName: string | null; status: string;
  startedAt: string; submittedAt: string | null; totalScore: number; percentage: number;
  completedQuestions: number; totalQuestions: number; testTitle: string; testDuration: number;
  riskScore: number; suspicionLevel: string; securityEventCounts: Record<string, number | undefined>;
  securityEvents: SecurityEvent[]; totalSecurityEvents: number;
  proProctoring?: { cameraEnabled: boolean; micEnabled: boolean; faceMissingCount: number; multipleFacesCount: number; noiseWarningCount: number; gazeAwayCount: number; phoneDetectedCount: number; faceNotCenteredCount: number };
  questionSummary: { questionId: string; questionTitle: string; difficulty: string; category: string; language: string; sourceCode?: string | null; status: string; score: number; passedCases: number; totalCases: number; submittedAt: string; submissionCount: number }[];
}
interface TestInfo { id: string; title: string; securityLevel: string; duration: number; questions: unknown[] }

type Filter = 'all' | 'COMPLETED' | 'IN_PROGRESS' | 'flagged';
type Sort = 'score' | 'risk' | 'recent' | 'email';
const SUB_CHIP: Record<string, string> = { PASSED: 'green', PARTIAL: 'amber', FAILED: 'rose' };
const LANG: Record<string, string> = { python: 'Python', javascript: 'JavaScript', java: 'Java', cpp: 'C++', c: 'C' };

export default function CodingResultsPage() {
  const { id } = useParams<{ id: string }>();
  const [test, setTest] = useState<TestInfo | null>(null);
  const [results, setResults] = useState<Result[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('score');
  const [open, setOpen] = useState<Result | null>(null);

  useEffect(() => {
    Promise.all([api<TestInfo>(`/coding-tests/${id}`), api<Result[]>(`/coding-tests/${id}/results`)])
      .then(([t, r]) => { setTest(t); setResults(Array.isArray(r) ? r : []); })
      .catch((e) => setErrors(errorMessages(e)));
  }, [id]);

  const rank = useMemo(() => {
    const m = new Map<string, number>();
    [...(results ?? [])].filter((r) => r.status === 'COMPLETED').sort((a, b) => b.percentage - a.percentage).forEach((r, i) => m.set(r.id, i + 1));
    return m;
  }, [results]);

  const flagged = (r: Result) => ['HIGH', 'CRITICAL'].includes((r.suspicionLevel ?? '').toUpperCase());
  const shown = useMemo(() => {
    let list = (results ?? []).filter((r) => filter === 'all' || (filter === 'flagged' ? flagged(r) : r.status === filter));
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((r) => r.candidateEmail.toLowerCase().includes(q));
    const by: Record<Sort, (a: Result, b: Result) => number> = {
      score: (a, b) => b.percentage - a.percentage,
      risk: (a, b) => b.riskScore - a.riskScore,
      recent: (a, b) => +new Date(b.submittedAt ?? b.startedAt) - +new Date(a.submittedAt ?? a.startedAt),
      email: (a, b) => a.candidateEmail.localeCompare(b.candidateEmail),
    };
    return [...list].sort(by[sort]);
  }, [results, filter, search, sort]);

  if (!results) {
    return errors.length
      ? <div><Link href="/admin/tests?type=coding" className="sa-crumb"><SaIcon name="back" size={14} />Tests</Link><ErrorList errors={errors} /></div>
      : <Loading label="Loading results…" />;
  }

  const done = results.filter((r) => r.status === 'COMPLETED');
  const avg = done.length ? done.reduce((n, r) => n + r.percentage, 0) / done.length : 0;
  const top = done.length ? Math.max(...done.map((r) => r.percentage)) : 0;
  const risky = results.filter(flagged).length;
  const sec = SECURITY_META[test?.securityLevel ?? 'BASIC'] ?? SECURITY_META.BASIC;

  const exportCsv = () => downloadCsv(`${(test?.title ?? 'coding-results').replace(/[^\w-]+/g, '-')}.csv`, [
    ['Rank', 'Email', 'Status', 'Score', 'Percentage', 'Solved', 'Risk score', 'Risk level', 'Integrity events', 'Tab switches', 'Copy/paste', 'Fullscreen exits', 'Started', 'Submitted'],
    ...shown.map((r) => [
      rank.get(r.id) ?? '', r.candidateEmail, r.status, r.totalScore, r.percentage.toFixed(1), `${r.completedQuestions}/${r.totalQuestions}`,
      r.riskScore, r.suspicionLevel, r.totalSecurityEvents, r.securityEventCounts.TAB_SWITCH ?? 0,
      (r.securityEventCounts.COPY_ATTEMPT ?? 0) + (r.securityEventCounts.PASTE_ATTEMPT ?? 0), r.securityEventCounts.FULLSCREEN_EXIT ?? 0,
      fmtDateTime(r.startedAt), r.submittedAt ? fmtDateTime(r.submittedAt) : '',
    ]),
  ]);

  return (
    <div className="fade">
      <Link href={`/admin/coding-tests/${id}`} className="sa-crumb"><SaIcon name="back" size={14} />{test?.title ?? 'Coding test'}</Link>
      <div className="sa-head">
        <div>
          <h1>Results</h1>
          <div className="chips" style={{ marginTop: 8 }}>
            <span className="chip sky">Coding</span>
            <span className={`chip ${sec.chip}`}>{sec.label} security</span>
            <span className="chip">{test?.questions.length ?? 0} problems · {test?.duration ?? 0} min</span>
          </div>
        </div>
        <div className="act">
          <button className="btn" onClick={exportCsv} disabled={!shown.length}><SaIcon name="upload" size={16} />Export CSV</button>
          <Link href={`/admin/coding-tests/${id}/assign`} className="btn dark"><SaIcon name="mail" size={16} />Invite more</Link>
        </div>
      </div>

      <div className="grid sa-kpis">
        <div className="tile dark"><div className="lbl"><SaIcon name="users" size={15} />Candidates</div><div className="num">{results.length}</div><div className="sub">{done.length} finished · {results.length - done.length} in progress</div></div>
        <div className="tile indigo"><div className="lbl"><SaIcon name="chart" size={15} />Average score</div><div className="num">{Math.round(avg)}<small>%</small></div><div className="sub">of finished attempts</div></div>
        <div className="tile lime"><div className="lbl"><SaIcon name="bolt" size={15} />Top score</div><div className="num">{Math.round(top)}<small>%</small></div><div className="sub">best candidate</div></div>
        <div className={`tile ${risky ? 'rose' : 'amber'}`}><div className="lbl"><SaIcon name="shield" size={15} />Flagged</div><div className="num">{risky}</div><div className="sub">high-risk integrity reports</div></div>
      </div>

      <div className="tile line" style={{ marginTop: 12 }}>
        <div className="sa-tabs" role="tablist" aria-label="Filter results" style={{ marginTop: -6 }}>
          {([['all', 'All', results.length], ['COMPLETED', 'Finished', done.length], ['IN_PROGRESS', 'In progress', results.length - done.length], ['flagged', 'Flagged', risky]] as [Filter, string, number][]).map(([k, l, n]) => (
            <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}<span className="chip">{n}</span></button>
          ))}
        </div>
        <div className="sa-toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Search by email" label="Search candidates" />
          <select className="input" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort results">
            <option value="score">Highest score</option><option value="risk">Highest risk</option><option value="recent">Most recent</option><option value="email">Email A–Z</option>
          </select>
        </div>
        {results.length === 0 ? (
          <Empty icon="chart" title="No attempts yet" action={<Link href={`/admin/coding-tests/${id}/assign`} className="btn dark"><SaIcon name="mail" size={16} />Invite candidates</Link>}>
            Results appear here as soon as candidates start the test.
          </Empty>
        ) : shown.length === 0 ? <Empty title="No results match">Try another filter.</Empty> : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead><tr><th className="num-col">#</th><th>Candidate</th><th>Status</th><th>Score</th><th className="num-col">Solved</th><th>Integrity</th><th>Submitted</th><th className="act-col"><span className="sr-only">Report</span></th></tr></thead>
              <tbody>
                {shown.map((r) => {
                  const risk = riskChip(r.suspicionLevel);
                  return (
                    <tr key={r.id} onClick={() => setOpen(r)} style={{ cursor: 'pointer' }}>
                      <td className="num-col"><span className="rc-rank">{rank.get(r.id) ?? '–'}</span></td>
                      <td><div className="sa-cell-user"><span className="avatar">{r.candidateEmail[0]?.toUpperCase()}</span><span className="t1" style={{ fontWeight: 500 }}>{r.candidateEmail}</span></div></td>
                      <td><span className={`chip dot ${r.status === 'COMPLETED' ? 'green' : 'indigo'}`}>{r.status === 'COMPLETED' ? 'Finished' : 'In progress'}</span></td>
                      <td><div className="rc-score"><span className="bar"><i style={{ width: `${Math.min(100, r.percentage)}%`, background: scoreTone(r.percentage) }} /></span><b>{pct(r.percentage)}</b></div></td>
                      <td className="num-col">{r.completedQuestions}/{r.totalQuestions}</td>
                      <td><span className={`chip ${risk.cls}`}>{risk.label}</span> <span className="t2" style={{ display: 'inline' }}>{r.totalSecurityEvents} event{r.totalSecurityEvents === 1 ? '' : 's'}</span></td>
                      <td className="t2" style={{ whiteSpace: 'nowrap' }}>{r.submittedAt ? fmtDateTime(r.submittedAt) : '—'}</td>
                      <td className="act-col"><button className="btn sm" onClick={(e) => { e.stopPropagation(); setOpen(r); }}>Report</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {open && <ReportDrawer result={open} pro={test?.securityLevel === 'PRO'} onClose={() => setOpen(null)} />}
    </div>
  );
}

type Tab = 'overview' | 'code' | 'integrity' | 'timeline';

function ReportDrawer({ result, pro, onClose }: { result: Result; pro: boolean; onClose: () => void }) {
  const toast = useToast();
  const [report, setReport] = useState<Report | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>('overview');

  const load = useCallback(async () => {
    try {
      setReport(pro
        ? await api<Report>(`/coding-attempts/${result.id}/pro/report`).catch(() => api<Report>(`/coding-attempts/${result.id}/report`))
        : await api<Report>(`/coding-attempts/${result.id}/report`));
    } catch (e) {
      setErrors(errorMessages(e));
    }
  }, [pro, result.id]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); };
  }, [load, onClose]);

  const risk = riskChip(report?.suspicionLevel ?? result.suspicionLevel);
  const took = report?.submittedAt ? (+new Date(report.submittedAt) - +new Date(report.startedAt)) / 1000 : NaN;
  const counts = Object.entries(report?.securityEventCounts ?? {}).filter(([, v]) => (v ?? 0) > 0).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));

  return (
    <>
      <div className="rc-drawer-bg" onClick={onClose} />
      <aside className="rc-drawer" role="dialog" aria-modal="true" aria-label={`Report for ${result.candidateEmail}`}>
        <div className="rc-drawer-h">
          <span className="avatar">{result.candidateEmail[0]?.toUpperCase()}</span>
          <h2>{report?.candidateName || result.candidateEmail}</h2>
          <button className="sa-x" aria-label="Close report" onClick={onClose}><SaIcon name="x" /></button>
        </div>
        <div className="rc-drawer-b">
          <ErrorList errors={errors} />
          {!report && !errors.length && <Loading label="Loading report…" />}
          {report && (
            <>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(4,minmax(0,1fr))' }}>
                <div className="tile dark" style={{ padding: 14 }}><div className="lbl">Score</div><div className="num" style={{ fontSize: 28 }}>{pct(report.percentage)}</div><div className="sub">{report.totalScore} points</div></div>
                <div className="tile line" style={{ padding: 14 }}><div className="lbl">Solved</div><div className="num" style={{ fontSize: 28 }}>{report.completedQuestions}<small>/{report.totalQuestions}</small></div></div>
                <div className="tile line" style={{ padding: 14 }}><div className="lbl">Time taken</div><div className="num" style={{ fontSize: 22 }}>{fmtDuration(took)}</div><div className="sub">of {report.testDuration} min</div></div>
                <div className="tile line" style={{ padding: 14 }}><div className="lbl">Risk</div><div className="num" style={{ fontSize: 28 }}>{report.riskScore}</div><span className={`chip ${risk.cls}`}>{risk.label}</span></div>
              </div>

              <div className="sa-tabs" role="tablist" style={{ marginBottom: 4 }}>
                {([['overview', 'Overview'], ['code', `Code (${report.questionSummary.length})`], ['integrity', 'Integrity'], ['timeline', `Timeline (${report.securityEvents.length})`]] as [Tab, string][]).map(([k, l]) => (
                  <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
                ))}
              </div>

              {tab === 'overview' && (
                <div className="tile line">
                  <dl className="sa-kv">
                    <dt>Email</dt><dd>{report.candidateEmail}</dd>
                    <dt>Status</dt><dd>{report.status === 'COMPLETED' ? 'Finished' : 'In progress'}</dd>
                    <dt>Started</dt><dd>{fmtDateTime(report.startedAt)}</dd>
                    <dt>Submitted</dt><dd>{report.submittedAt ? fmtDateTime(report.submittedAt) : 'Not yet'}</dd>
                    <dt>Integrity events</dt><dd>{report.totalSecurityEvents}</dd>
                  </dl>
                  <h3 style={{ fontSize: 14, margin: '18px 0 8px' }}>Per problem</h3>
                  {report.questionSummary.length === 0 ? <p className="t2">No submissions.</p> : report.questionSummary.map((q) => (
                    <div key={q.questionId} className="sa-meter" style={{ gridTemplateColumns: 'minmax(120px,1fr) 120px 60px' }}>
                      <span className="t1" style={{ fontWeight: 500, fontSize: 13.5 }}>{q.questionTitle}</span>
                      <span className="bar"><i style={{ width: `${q.totalCases ? (q.passedCases / q.totalCases) * 100 : 0}%`, background: scoreTone(q.totalCases ? (q.passedCases / q.totalCases) * 100 : 0) }} /></span>
                      <span className="v">{q.passedCases}/{q.totalCases}</span>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'code' && (
                report.questionSummary.length === 0 ? <div className="tile line"><Empty icon="code" title="No code submitted">The candidate didn&apos;t submit any problem.</Empty></div> :
                report.questionSummary.map((q) => (
                  <div key={q.questionId} className="tile line">
                    <div className="tile-h" style={{ flexWrap: 'wrap' }}>
                      <h3 style={{ margin: 0 }}>{q.questionTitle}</h3>
                      <div className="chips">
                        <span className={`chip ${SUB_CHIP[q.status] ?? ''}`}>{q.status === 'PASSED' ? 'Passed' : q.status === 'PARTIAL' ? 'Partial' : 'Failed'}</span>
                        <span className="chip">{q.passedCases}/{q.totalCases} tests</span>
                        <span className="chip">{LANG[q.language] ?? q.language}</span>
                        <span className="chip">{q.submissionCount} submission{q.submissionCount === 1 ? '' : 's'}</span>
                      </div>
                    </div>
                    {q.sourceCode ? (
                      <>
                        <pre className="rc-code">{q.sourceCode}</pre>
                        <button className="btn sm" style={{ marginTop: 8 }} onClick={() => { navigator.clipboard?.writeText(q.sourceCode ?? ''); toast('Code copied.'); }}><SaIcon name="copy" size={14} />Copy code</button>
                      </>
                    ) : <p className="t2">Code not available for this submission.</p>}
                  </div>
                ))
              )}

              {tab === 'integrity' && (
                <div className="tile line">
                  {report.proProctoring && (
                    <>
                      <h3 style={{ fontSize: 14, margin: '0 0 8px' }}>Pro proctoring</h3>
                      <div className="rc-stats" style={{ marginBottom: 16 }}>
                        <div className="rc-stat"><p className="t2">Camera</p><b style={{ color: report.proProctoring.cameraEnabled ? 'var(--green)' : 'var(--rose)' }}>{report.proProctoring.cameraEnabled ? 'On' : 'Off'}</b></div>
                        <div className="rc-stat"><p className="t2">Microphone</p><b style={{ color: report.proProctoring.micEnabled ? 'var(--green)' : 'var(--rose)' }}>{report.proProctoring.micEnabled ? 'On' : 'Off'}</b></div>
                        <div className="rc-stat"><p className="t2">No face</p><b>{report.proProctoring.faceMissingCount}</b></div>
                        <div className="rc-stat"><p className="t2">Extra faces</p><b>{report.proProctoring.multipleFacesCount}</b></div>
                        <div className="rc-stat"><p className="t2">Noise</p><b>{report.proProctoring.noiseWarningCount}</b></div>
                        <div className="rc-stat"><p className="t2">Phone</p><b>{report.proProctoring.phoneDetectedCount}</b></div>
                      </div>
                    </>
                  )}
                  <h3 style={{ fontSize: 14, margin: '0 0 8px' }}>Events by type</h3>
                  {counts.length === 0 ? <div className="alert ok">No integrity events recorded.</div> : counts.map(([k, v]) => (
                    <div key={k} className="sa-meter" style={{ gridTemplateColumns: 'minmax(140px,1fr) 1fr 40px' }}>
                      <span><span className={`sa-dot ${eventSeverity(k) === 'bad' ? 'bad' : eventSeverity(k) === 'warn' ? 'warn' : ''}`} /> {eventLabel(k)}</span>
                      <span className="bar"><i style={{ width: `${((v ?? 0) / Math.max(...counts.map((c) => c[1] ?? 0))) * 100}%`, background: eventSeverity(k) === 'bad' ? 'var(--rose)' : 'var(--amber)' }} /></span>
                      <span className="v">{v}</span>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'timeline' && (
                <div className="tile line">
                  {report.securityEvents.length === 0 ? <div className="alert ok">No integrity events — a clean attempt.</div> : (
                    <ol className="rc-timeline">
                      {report.securityEvents.map((ev) => {
                        const secs = Math.max(0, (+new Date(ev.timestamp) - +new Date(report.startedAt)) / 1000);
                        const details = Object.entries(ev.details ?? {}).filter(([k]) => k !== 'timestamp' && k !== 'url');
                        return (
                          <li key={ev.id}>
                            <span className="when">+{fmtDuration(secs)}</span>
                            <span className={`dot ${eventSeverity(ev.eventType) === 'bad' ? 'bad' : eventSeverity(ev.eventType) === 'warn' ? 'warn' : ''}`} />
                            <div>
                              <b style={{ fontWeight: 500 }}>{eventLabel(ev.eventType)}</b>
                              <span className="t2" style={{ display: 'block', margin: 0 }}>{new Date(ev.timestamp).toLocaleTimeString()}{details.length ? ` · ${details.map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`).join(' · ')}` : ''}</span>
                              {ev.screenshotUrl && (
                                <a href={ev.screenshotUrl} target="_blank" rel="noopener noreferrer" className="rc-shot">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={ev.screenshotUrl} alt={`Screen capture at ${eventLabel(ev.eventType)}`} loading="lazy" />
                                  <span>Screen capture · open full size</span>
                                </a>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </>
  );
}
