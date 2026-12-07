'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, errorMessages, fmtDate, SECURITY_META } from '@/components/recruiter/lib';
import { ErrorList, Loading, SaIcon } from '@/components/super-admin/ui';

interface TestCase { id: string; input: string; expectedOutput: string; explanation: string | null; isHidden: boolean }
interface Problem {
  id: string; title: string; slug: string; category: string; difficulty: string; description: string;
  inputFormat: string | null; outputFormat: string | null; constraints: string | null;
  starterCodes?: Record<string, string> | null; outputValidator?: string; testCases?: TestCase[];
}
interface Assessment {
  id: string; title: string; description: string | null; duration: number; securityLevel: string; createdAt: string;
  questions: { id: string; order: number; question: Problem }[];
  _count?: { invitations: number; attempts: number };
}
const DIFF_CHIP: Record<string, string> = { EASY: 'green', MEDIUM: 'amber', HARD: 'rose' };
const LANG: Record<string, string> = { python: 'Python', javascript: 'JavaScript', java: 'Java', cpp: 'C++', c: 'C' };
const cap = (s: string) => (s ? s[0] + s.slice(1).toLowerCase() : s);

export default function CodingTestView() {
  const { id } = useParams<{ id: string }>();
  const [test, setTest] = useState<Assessment | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    api<Assessment>(`/coding-tests/${id}`)
      .then((t) => { setTest(t); if (t.questions[0]) setOpen({ [t.questions[0].id]: true }); })
      .catch((e) => setErrors(errorMessages(e)));
  }, [id]);

  if (!test) {
    return errors.length
      ? <div><Link href="/admin/tests?type=coding" className="sa-crumb"><SaIcon name="back" size={14} />Tests</Link><ErrorList errors={errors} /></div>
      : <Loading label="Loading coding test…" />;
  }

  const sec = SECURITY_META[test.securityLevel] ?? SECURITY_META.BASIC;
  const totalCases = test.questions.reduce((n, q) => n + (q.question.testCases?.length ?? 0), 0);
  const hiddenCases = test.questions.reduce((n, q) => n + (q.question.testCases?.filter((t) => t.isHidden).length ?? 0), 0);

  return (
    <div className="fade">
      <Link href="/admin/tests?type=coding" className="sa-crumb"><SaIcon name="back" size={14} />Tests</Link>
      <div className="sa-head">
        <div>
          <h1>{test.title}</h1>
          <div className="chips" style={{ marginTop: 8 }}>
            <span className="chip sky">Coding</span>
            <span className={`chip ${sec.chip}`} title={sec.hint}>{sec.label} security</span>
            <span className="chip"><SaIcon name="clock" size={12} />{test.duration} min</span>
            <span className="chip"><SaIcon name="calendar" size={12} />Created {fmtDate(test.createdAt)}</span>
          </div>
        </div>
        <div className="act">
          <Link href={`/admin/coding-tests/${id}/results`} className="btn"><SaIcon name="chart" size={16} />Results</Link>
          <Link href={`/admin/coding-tests/${id}/assign`} className="btn dark"><SaIcon name="mail" size={16} />Invite candidates</Link>
        </div>
      </div>

      <div className="grid sa-kpis">
        <div className="tile dark"><div className="lbl"><SaIcon name="code" size={15} />Problems</div><div className="num">{test.questions.length}</div>
          <div className="sub">{['EASY', 'MEDIUM', 'HARD'].map((d) => `${test.questions.filter((q) => q.question.difficulty?.toUpperCase() === d).length} ${cap(d).toLowerCase()}`).join(' · ')}</div></div>
        <div className="tile indigo"><div className="lbl"><SaIcon name="shield" size={15} />Test cases</div><div className="num">{totalCases}</div><div className="sub">{hiddenCases} hidden from candidates</div></div>
        <div className="tile lime"><div className="lbl"><SaIcon name="mail" size={15} />Invited</div><div className="num">{test._count?.invitations ?? 0}</div><div className="sub">candidates</div></div>
        <div className="tile amber"><div className="lbl"><SaIcon name="check" size={15} />Attempts</div><div className="num">{test._count?.attempts ?? 0}</div><div className="sub">started or finished</div></div>
      </div>

      {test.description && (
        <div className="tile line" style={{ marginTop: 12 }}>
          <div className="lbl" style={{ marginBottom: 6 }}><SaIcon name="file" size={15} />Instructions for candidates</div>
          <p style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{test.description}</p>
        </div>
      )}

      <div className="tile line" style={{ marginTop: 12 }}>
        <div className="tile-h"><h2>Problems</h2><span className="t2">in the order candidates see them</span></div>
        <div className="rc-problems">
          {test.questions.map((q, i) => {
            const p = q.question;
            const samples = (p.testCases ?? []).filter((t) => !t.isHidden);
            const hidden = (p.testCases ?? []).length - samples.length;
            const isOpen = !!open[q.id];
            return (
              <section key={q.id} className={`rc-problem${isOpen ? ' open' : ''}`}>
                <button className="rc-problem-h" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [q.id]: !o[q.id] }))}>
                  <span className="rc-rank">{i + 1}</span>
                  <span className="grow" style={{ textAlign: 'left' }}>
                    <b>{p.title}</b>
                    <span className="t2" style={{ display: 'block', margin: 0 }}>{p.category} · {samples.length} sample · {hidden} hidden case{hidden === 1 ? '' : 's'}</span>
                  </span>
                  <span className={`chip ${DIFF_CHIP[p.difficulty?.toUpperCase()] ?? ''}`}>{cap(p.difficulty)}</span>
                  <SaIcon name={isOpen ? 'up' : 'down'} size={16} />
                </button>
                {isOpen && (
                  <div className="rc-problem-b">
                    <p className="txt">{p.description}</p>
                    {p.inputFormat && <><h4>Input format</h4><p className="txt">{p.inputFormat}</p></>}
                    {p.outputFormat && <><h4>Output format</h4><p className="txt">{p.outputFormat}</p></>}
                    {p.constraints && <><h4>Constraints</h4><p className="txt">{p.constraints}</p></>}
                    {samples.map((t, n) => (
                      <div key={t.id}>
                        <h4>Example {n + 1}</h4>
                        <div className="sa-form-2">
                          <div><div className="t2" style={{ margin: '0 0 4px' }}>Input</div><pre className="rc-pre">{t.input || ' '}</pre></div>
                          <div><div className="t2" style={{ margin: '0 0 4px' }}>Output</div><pre className="rc-pre">{t.expectedOutput || ' '}</pre></div>
                        </div>
                        {t.explanation && <p className="t2">{t.explanation}</p>}
                      </div>
                    ))}
                    <div className="chips" style={{ marginTop: 12 }}>
                      {Object.keys(p.starterCodes ?? {}).map((l) => <span key={l} className="chip">{LANG[l] ?? l} starter</span>)}
                      {hidden > 0 && <span className="chip dark"><SaIcon name="eyeOff" size={12} />{hidden} hidden test case{hidden === 1 ? '' : 's'}</span>}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
