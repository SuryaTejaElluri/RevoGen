'use client';

// MCQ test results (Basic and Pro): ranked table, filters, CSV export and an
// integrity report drawer per candidate.
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, errorMessages, fmtDateTime, pct, scoreTone, SECURITY_META } from './lib';
import { downloadCsv, riskChip } from './integrity';
import { Empty, ErrorList, Loading, SaIcon, SearchBox } from '@/components/super-admin/ui';

interface Report {
  cameraEnabled: boolean; microphoneEnabled: boolean; tabSwitches: number; fullscreenViolations: number;
  idleEvents: number; resizeEvents: number; riskScore: number; securityScore: number; faceMissingEvents: number;
  focusLossEvents: number; multipleFaceEvents: number; noiseWarnings: number; possibleMultiMonitor: boolean;
  suspicionLevel: string; copyAttempts: number; rightClickAttempts: number; cameraDisconnectEvents: number; microphoneDisconnectEvents: number;
}
interface Attempt {
  id: string; score: number; totalQuestions: number; percentage: number; createdAt: string;
  tabSwitches: number; fullscreenViolations: number; copyAttempts: number; rightClickAttempts: number;
  user: { id: string; name: string; email: string } | null;
  proctoringReport: Report | null;
}
interface TestInfo { id: string; title: string; duration: number; securityLevel: string; questions: unknown[]; _count: { invitations: number; attempts: number } }

type Filter = 'all' | 'pass' | 'flagged';
type Sort = 'score' | 'risk' | 'recent' | 'name';

export default function McqResults({ testId, pro }: { testId: string; pro: boolean }) {
  const [test, setTest] = useState<TestInfo | null>(null);
  const [rows, setRows] = useState<Attempt[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('score');
  const [passMark, setPassMark] = useState(60);
  const [open, setOpen] = useState<Attempt | null>(null);

  useEffect(() => {
    Promise.all([api<TestInfo>(`/tests/${testId}/manage`), api<Attempt[]>(`/tests/${testId}/results`)])
      .then(([t, r]) => { setTest(t); setRows(Array.isArray(r) ? r : []); })
      .catch((e) => setErrors(errorMessages(e)));
  }, [testId]);

  const risk = (a: Attempt) => a.proctoringReport?.riskScore ?? 0;
  const isFlagged = (a: Attempt) => ['HIGH', 'CRITICAL'].includes((a.proctoringReport?.suspicionLevel ?? '').toUpperCase()) || risk(a) >= 50;
  const name = (a: Attempt) => a.user?.name || a.user?.email || 'Unknown candidate';

  const rank = useMemo(() => {
    const m = new Map<string, number>();
    [...(rows ?? [])].sort((a, b) => b.percentage - a.percentage).forEach((a, i) => m.set(a.id, i + 1));
    return m;
  }, [rows]);

  const shown = useMemo(() => {
    let list = (rows ?? []).filter((a) => filter === 'all' || (filter === 'pass' ? a.percentage >= passMark : isFlagged(a)));
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((a) => `${a.user?.name ?? ''} ${a.user?.email ?? ''}`.toLowerCase().includes(q));
    const by: Record<Sort, (a: Attempt, b: Attempt) => number> = {
      score: (a, b) => b.percentage - a.percentage,
      risk: (a, b) => risk(b) - risk(a),
      recent: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
      name: (a, b) => name(a).localeCompare(name(b)),
    };
    return [...list].sort(by[sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, filter, search, sort, passMark]);

  if (!rows) {
    return errors.length
      ? <div><Link href="/admin/tests?type=mcq" className="sa-crumb"><SaIcon name="back" size={14} />Tests</Link><ErrorList errors={errors} /></div>
      : <Loading label="Loading results…" />;
  }

  const avg = rows.length ? rows.reduce((n, a) => n + a.percentage, 0) / rows.length : 0;
  const passed = rows.filter((a) => a.percentage >= passMark).length;
  const flagged = rows.filter(isFlagged).length;
  const invited = test?._count.invitations ?? 0;
  const sec = SECURITY_META[test?.securityLevel ?? (pro ? 'PRO' : 'BASIC')];

  const exportCsv = () => downloadCsv(`${(test?.title ?? 'mcq-results').replace(/[^\w-]+/g, '-')}.csv`, [
    ['Rank', 'Name', 'Email', 'Score', 'Out of', 'Percentage', `Passed (${passMark}%)`, 'Risk score', 'Risk level', 'Tab switches', 'Fullscreen exits', 'Copy attempts', 'Right clicks',
      ...(pro ? ['Camera', 'Microphone', 'No face', 'Multiple faces', 'Noise warnings', 'Multi-monitor'] : []), 'Submitted'],
    ...shown.map((a) => {
      const r = a.proctoringReport;
      return [rank.get(a.id) ?? '', a.user?.name ?? '', a.user?.email ?? '', a.score, a.totalQuestions, a.percentage.toFixed(1), a.percentage >= passMark ? 'Yes' : 'No',
        r?.riskScore ?? 0, r?.suspicionLevel ?? '', r?.tabSwitches ?? a.tabSwitches, r?.fullscreenViolations ?? a.fullscreenViolations, r?.copyAttempts ?? a.copyAttempts, r?.rightClickAttempts ?? a.rightClickAttempts,
        ...(pro ? [r?.cameraEnabled ? 'On' : 'Off', r?.microphoneEnabled ? 'On' : 'Off', r?.faceMissingEvents ?? 0, r?.multipleFaceEvents ?? 0, r?.noiseWarnings ?? 0, r?.possibleMultiMonitor ? 'Yes' : 'No'] : []),
        fmtDateTime(a.createdAt)];
    }),
  ]);

  return (
    <div className="fade">
      <Link href={`/admin/tests/${testId}/questions`} className="sa-crumb"><SaIcon name="back" size={14} />{test?.title ?? 'Test'}</Link>
      <div className="sa-head">
        <div>
          <h1>Results</h1>
          <div className="chips" style={{ marginTop: 8 }}>
            <span className="chip indigo">MCQ</span>
            {sec && <span className={`chip ${sec.chip}`}>{sec.label} security</span>}
            <span className="chip">{test?.questions.length ?? 0} questions · {test?.duration ?? 0} min</span>
          </div>
        </div>
        <div className="act">
          <button className="btn" onClick={exportCsv} disabled={!shown.length}><SaIcon name="upload" size={16} />Export CSV</button>
          <Link href={`/admin/tests/${testId}/invite`} className="btn dark"><SaIcon name="mail" size={16} />Invite more</Link>
        </div>
      </div>

      <div className="grid sa-kpis">
        <div className="tile dark"><div className="lbl"><SaIcon name="users" size={15} />Submitted</div><div className="num">{rows.length}</div><div className="sub">of {invited} invited{invited > rows.length ? ` · ${invited - rows.length} yet to take it` : ''}</div></div>
        <div className="tile indigo"><div className="lbl"><SaIcon name="chart" size={15} />Average</div><div className="num">{Math.round(avg)}<small>%</small></div><div className="sub">across all candidates</div></div>
        <div className="tile lime"><div className="lbl"><SaIcon name="check" size={15} />Passed</div><div className="num">{passed}</div><div className="sub">scored {passMark}% or more</div></div>
        <div className={`tile ${flagged ? 'rose' : 'amber'}`}><div className="lbl"><SaIcon name="shield" size={15} />Flagged</div><div className="num">{flagged}</div><div className="sub">high-risk integrity reports</div></div>
      </div>

      <div className="tile line" style={{ marginTop: 12 }}>
        <div className="sa-tabs" role="tablist" aria-label="Filter results" style={{ marginTop: -6 }}>
          {([['all', 'All', rows.length], ['pass', 'Passed', passed], ['flagged', 'Flagged', flagged]] as [Filter, string, number][]).map(([k, l, n]) => (
            <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}<span className="chip">{n}</span></button>
          ))}
        </div>
        <div className="sa-toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Search name or email" label="Search candidates" />
          <select className="input" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort results">
            <option value="score">Highest score</option><option value="risk">Highest risk</option><option value="recent">Most recent</option><option value="name">Name A–Z</option>
          </select>
          <label className="t2" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            Pass mark
            <input type="range" min={0} max={100} step={5} value={passMark} onChange={(e) => setPassMark(Number(e.target.value))} aria-label="Pass mark" style={{ accentColor: 'var(--ink)' }} />
            <b style={{ color: 'var(--ink)', minWidth: 36 }}>{passMark}%</b>
          </label>
        </div>
        {rows.length === 0 ? (
          <Empty icon="chart" title="No submissions yet" action={<Link href={`/admin/tests/${testId}/invite`} className="btn dark"><SaIcon name="mail" size={16} />Invite candidates</Link>}>
            Scores appear here the moment candidates submit.
          </Empty>
        ) : shown.length === 0 ? <Empty title="No results match">Try another filter.</Empty> : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead><tr><th className="num-col">#</th><th>Candidate</th><th>Score</th><th className="num-col">Correct</th><th>Integrity</th><th>Submitted</th><th className="act-col"><span className="sr-only">Report</span></th></tr></thead>
              <tbody>
                {shown.map((a) => {
                  const rc = riskChip(a.proctoringReport?.suspicionLevel);
                  return (
                    <tr key={a.id} onClick={() => setOpen(a)} style={{ cursor: 'pointer' }}>
                      <td className="num-col"><span className="rc-rank">{rank.get(a.id)}</span></td>
                      <td>
                        <div className="sa-cell-user">
                          <span className="avatar">{name(a)[0]?.toUpperCase()}</span>
                          <div style={{ minWidth: 0 }}><p className="t1">{a.user?.name || '—'}</p><p className="t2" style={{ margin: 0 }}>{a.user?.email}</p></div>
                        </div>
                      </td>
                      <td>
                        <div className="rc-score"><span className="bar"><i style={{ width: `${Math.min(100, a.percentage)}%`, background: scoreTone(a.percentage) }} /></span><b>{pct(a.percentage)}</b></div>
                        {a.percentage >= passMark && <span className="chip green" style={{ marginTop: 4 }}>Pass</span>}
                      </td>
                      <td className="num-col">{a.score}/{a.totalQuestions}</td>
                      <td><span className={`chip ${rc.cls}`}>{rc.label}</span> <span className="t2" style={{ display: 'inline' }}>{risk(a)}/100</span></td>
                      <td className="t2" style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(a.createdAt)}</td>
                      <td className="act-col"><button className="btn sm" onClick={(e) => { e.stopPropagation(); setOpen(a); }}>Report</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {open && <AttemptDrawer a={open} pro={pro} rankNo={rank.get(open.id) ?? 0} total={rows.length} passMark={passMark} onClose={() => setOpen(null)} />}
    </div>
  );
}

function AttemptDrawer({ a, pro, rankNo, total, passMark, onClose }: { a: Attempt; pro: boolean; rankNo: number; total: number; passMark: number; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const r = a.proctoringReport;
  const rc = riskChip(r?.suspicionLevel);
  const item = (label: string, value: number | boolean | undefined, okWhen: (v: number | boolean) => boolean = (v) => v === 0 || v === false) => {
    const v = value ?? 0;
    const ok = okWhen(v);
    return (
      <div className="sa-check" style={{ justifyContent: 'space-between' }} key={label}>
        <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className={`sa-dot ${ok ? 'ok' : 'bad'}`} />{label}</span>
        <b style={{ color: ok ? undefined : 'var(--rose)' }}>{typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v}</b>
      </div>
    );
  };

  return (
    <>
      <div className="rc-drawer-bg" onClick={onClose} />
      <aside className="rc-drawer" role="dialog" aria-modal="true" aria-label={`Report for ${a.user?.email ?? 'candidate'}`}>
        <div className="rc-drawer-h">
          <span className="avatar">{(a.user?.name || a.user?.email || '?')[0]?.toUpperCase()}</span>
          <h2>{a.user?.name || a.user?.email}</h2>
          <button className="sa-x" aria-label="Close report" onClick={onClose}><SaIcon name="x" /></button>
        </div>
        <div className="rc-drawer-b">
          <div className="grid" style={{ gridTemplateColumns: 'repeat(4,minmax(0,1fr))' }}>
            <div className="tile dark" style={{ padding: 14 }}><div className="lbl">Score</div><div className="num" style={{ fontSize: 28 }}>{pct(a.percentage)}</div><div className="sub">{a.percentage >= passMark ? 'Pass' : 'Below pass mark'}</div></div>
            <div className="tile line" style={{ padding: 14 }}><div className="lbl">Correct</div><div className="num" style={{ fontSize: 28 }}>{a.score}<small>/{a.totalQuestions}</small></div></div>
            <div className="tile line" style={{ padding: 14 }}><div className="lbl">Rank</div><div className="num" style={{ fontSize: 28 }}>{rankNo}<small>/{total}</small></div></div>
            <div className="tile line" style={{ padding: 14 }}><div className="lbl">Risk</div><div className="num" style={{ fontSize: 28 }}>{r?.riskScore ?? 0}</div><span className={`chip ${rc.cls}`}>{rc.label}</span></div>
          </div>
          <div className="tile line">
            <dl className="sa-kv">
              <dt>Email</dt><dd>{a.user?.email}</dd>
              <dt>Submitted</dt><dd>{fmtDateTime(a.createdAt)}</dd>
              <dt>Security score</dt><dd>{r?.securityScore ?? 100}/100</dd>
            </dl>
          </div>
          <div className="tile line">
            <h3 style={{ fontSize: 14, margin: '0 0 8px' }}>Browser monitoring</h3>
            {item('Tab switches', r?.tabSwitches ?? a.tabSwitches)}
            {item('Fullscreen exits', r?.fullscreenViolations ?? a.fullscreenViolations)}
            {item('Copy attempts', r?.copyAttempts ?? a.copyAttempts)}
            {item('Right-clicks', r?.rightClickAttempts ?? a.rightClickAttempts)}
            {item('Left the window', r?.focusLossEvents)}
            {item('Window resized', r?.resizeEvents)}
            {item('Idle periods', r?.idleEvents)}
          </div>
          {pro && (
            <div className="tile line">
              <h3 style={{ fontSize: 14, margin: '0 0 8px' }}>Pro proctoring</h3>
              {item('Camera on', r?.cameraEnabled, (v) => v === true)}
              {item('Microphone on', r?.microphoneEnabled, (v) => v === true)}
              {item('No face in camera', r?.faceMissingEvents)}
              {item('More than one face', r?.multipleFaceEvents)}
              {item('Noise warnings', r?.noiseWarnings)}
              {item('Camera disconnected', r?.cameraDisconnectEvents)}
              {item('Microphone disconnected', r?.microphoneDisconnectEvents)}
              {item('Possible second monitor', r?.possibleMultiMonitor)}
            </div>
          )}
          {!r && <div className="alert info">No integrity report was recorded for this attempt.</div>}
        </div>
      </aside>
    </>
  );
}
