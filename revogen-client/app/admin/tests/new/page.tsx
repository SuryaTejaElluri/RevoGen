'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, errorMessages, SECURITY_META } from '@/components/recruiter/lib';
import { ErrorList, Loading, SaIcon, useToast } from '@/components/super-admin/ui';

const TEMPLATES: Record<string, Record<string, number>> = {
  'Frontend developer': { React: 10, JavaScript: 10, DBMS: 5, Aptitude: 5 },
  'Backend developer': { Java: 10, SQL: 10, DBMS: 5, 'Computer Networks': 5 },
  'Java developer': { Java: 15, SQL: 5, DBMS: 5, DSA: 5 },
  'Python developer': { Python: 15, SQL: 5, DBMS: 5, Aptitude: 5 },
  'Full stack developer': { React: 10, JavaScript: 5, Java: 10, SQL: 5, DBMS: 5 },
  'AI engineer': { Python: 15, DSA: 10, SQL: 5, Aptitude: 5 },
};
const DEFAULT_SUBJECTS = ['Java', 'Python', 'JavaScript', 'React', 'DBMS', 'SQL', 'DSA', 'Operating Systems', 'Computer Networks', 'Aptitude'];
const DURATIONS = [15, 30, 45, 60, 90];

export default function NewMcqTestPage() {
  return <Suspense fallback={<Loading />}><NewMcqTest /></Suspense>;
}

function NewMcqTest() {
  // ?template=Java developer (from the Create test page) opens with that role filled in.
  const params = useSearchParams();
  const startTemplate = Object.keys(TEMPLATES).find((t) => t.toLowerCase() === (params.get('template') ?? '').toLowerCase()) ?? '';
  const router = useRouter();
  const toast = useToast();
  const [title, setTitle] = useState(startTemplate);
  const [duration, setDuration] = useState(30);
  const [security, setSecurity] = useState<'BASIC' | 'PRO'>('BASIC');
  const [autoGenerate, setAutoGenerate] = useState(true);
  const [template, setTemplate] = useState(startTemplate);
  const [counts, setCounts] = useState<Record<string, number>>(startTemplate ? { ...TEMPLATES[startTemplate] } : {});
  const [bank, setBank] = useState<Record<string, number> | null>(null);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    api<{ category: string; count: number }[]>('/question-bank/stats')
      .then((rows) => {
        const map: Record<string, number> = {};
        (Array.isArray(rows) ? rows : []).forEach((r) => {
          // merge spellings that differ only in case ("java" + "Java")
          const key = Object.keys(map).find((k) => k.toLowerCase() === r.category.trim().toLowerCase()) ?? r.category.trim();
          map[key] = (map[key] ?? 0) + r.count;
        });
        setBank(map);
      })
      .catch((e) => setErrors(errorMessages(e)));
  }, []);

  const available = (subject: string) => {
    if (!bank) return 0;
    const k = Object.keys(bank).find((x) => x.toLowerCase() === subject.toLowerCase());
    return k ? bank[k] : 0;
  };

  const subjects = useMemo(() => {
    const extra = Object.keys(bank ?? {}).filter((b) => !DEFAULT_SUBJECTS.some((d) => d.toLowerCase() === b.toLowerCase()));
    return [...DEFAULT_SUBJECTS, ...extra.sort()];
  }, [bank]);

  const chosen = subjects.filter((s) => (counts[s] ?? 0) > 0);
  const total = chosen.reduce((n, s) => n + (counts[s] ?? 0), 0);
  const over = autoGenerate ? chosen.filter((s) => counts[s] > available(s)) : [];

  const problems: string[] = [];
  if (title.trim().length < 3) problems.push('Give the test a title (at least 3 characters).');
  if (!chosen.length) problems.push('Pick at least one subject and how many questions.');
  if (over.length) problems.push(`Not enough questions in the bank for ${over.join(', ')}.`);

  const applyTemplate = (name: string) => {
    setTemplate(name);
    setCounts({ ...TEMPLATES[name] });
    if (!title.trim() || Object.keys(TEMPLATES).includes(title)) setTitle(name);
  };

  const setCount = (s: string, v: number) => {
    setTemplate('');
    setCounts((c) => ({ ...c, [s]: Math.max(0, Math.min(200, Math.round(Number.isFinite(v) ? v : 0))) }));
  };

  const create = async () => {
    setTouched(true);
    if (problems.length) return;
    setBusy(true);
    setErrors([]);
    try {
      const test = await api<{ id: string }>('/tests', {
        method: 'POST',
        body: { title: title.trim(), duration, securityLevel: security, autoGenerate, modules: chosen.map((s) => ({ module: s, questionCount: counts[s] })) },
      });
      toast(autoGenerate ? 'Test created. Review the questions, then invite candidates.' : 'Test created. Add your questions next.');
      router.push(`/admin/tests/${test.id}/questions`);
    } catch (e) {
      setErrors(errorMessages(e));
      setBusy(false);
    }
  };

  return (
    <div className="fade">
      <Link href="/admin/Create_Tests" className="sa-crumb"><SaIcon name="back" size={14} />Create a test</Link>
      <div className="sa-head">
        <div>
          <h1>New MCQ test</h1>
          <p>Choose subjects and how many questions from each. Questions are drawn at random from the shared bank.</p>
        </div>
      </div>

      <div className="sa-editor">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
          <div className="tile line">
            <div className="tile-h"><h2>Details</h2></div>
            <div className="sa-form">
              <div className={`field${touched && title.trim().length < 3 ? ' err' : ''}`}>
                <div className="lab"><label htmlFor="t-title">Test title</label><span className="count">{title.length}/150</span></div>
                <input id="t-title" className="input" maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Backend developer screening" />
                {touched && title.trim().length < 3 && <span className="msg">At least 3 characters.</span>}
              </div>
              <div className="field">
                <label>Time limit</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <div className="seg" role="radiogroup" aria-label="Time limit">
                    {DURATIONS.map((d) => (
                      <button key={d} type="button" role="radio" aria-checked={duration === d} className={duration === d ? 'on' : ''} onClick={() => setDuration(d)}>{d} min</button>
                    ))}
                  </div>
                  <input className="input" type="number" min={5} max={300} step={5} value={duration} style={{ width: 110 }}
                    onChange={(e) => setDuration(Math.max(5, Math.min(300, Number(e.target.value) || 5)))} aria-label="Custom time limit in minutes" />
                </div>
              </div>
              <div className="field">
                <label>Security</label>
                <div className="rc-choice" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))' }}>
                  {(['BASIC', 'PRO'] as const).map((lvl) => (
                    <button key={lvl} type="button" className={security === lvl ? 'on' : ''} onClick={() => setSecurity(lvl)} aria-pressed={security === lvl}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className={`chip ${SECURITY_META[lvl].chip}`}>{SECURITY_META[lvl].label}</span>{security === lvl && <SaIcon name="check" size={16} />}</span>
                      <p>{SECURITY_META[lvl].hint}.</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="tile line">
            <div className="tile-h" style={{ flexWrap: 'wrap' }}>
              <h2>Questions</h2>
              <label className="sa-toggle" title="Off: create the test empty and add questions yourself">
                <input type="checkbox" checked={autoGenerate} onChange={(e) => setAutoGenerate(e.target.checked)} />Draw from the bank automatically
              </label>
            </div>
            <p className="t2" style={{ margin: '-6px 0 12px' }}>Start from a role template or set counts per subject.</p>
            <div className="chips" style={{ marginBottom: 14 }}>
              {Object.keys(TEMPLATES).map((t) => (
                <button key={t} type="button" className={`chip${template === t ? ' dark' : ''}`} style={{ cursor: 'pointer', border: 0, padding: '6px 12px', fontSize: 13 }} onClick={() => applyTemplate(t)}>
                  {t}
                </button>
              ))}
            </div>
            <div className="sa-table-wrap">
              <table className="sa-table">
                <thead><tr><th>Subject</th><th className="num-col">In bank</th><th style={{ width: 180 }}>Questions</th><th style={{ width: '30%' }}><span className="sr-only">Share</span></th></tr></thead>
                <tbody>
                  {subjects.map((s) => {
                    const n = counts[s] ?? 0;
                    const av = available(s);
                    const short = autoGenerate && n > av;
                    return (
                      <tr key={s} style={{ opacity: !bank || av || n ? 1 : 0.55 }}>
                        <td><b style={{ fontWeight: 500 }}>{s}</b>{short && <span className="t2" style={{ display: 'block', color: 'var(--rose)', margin: 0 }}>Only {av} available</span>}</td>
                        <td className="num-col t2">{bank ? av : '…'}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <button type="button" className="sa-icon-btn" aria-label={`Fewer ${s} questions`} onClick={() => setCount(s, n - 5)} disabled={n === 0}>−</button>
                            <input className="input" type="number" min={0} max={200} value={n} style={{ width: 70, textAlign: 'center', padding: '7px 6px', borderColor: short ? 'var(--rose)' : undefined }}
                              onChange={(e) => setCount(s, Number(e.target.value))} aria-label={`${s} question count`} />
                            <button type="button" className="sa-icon-btn" aria-label={`More ${s} questions`} onClick={() => setCount(s, n + 5)}>+</button>
                          </div>
                        </td>
                        <td>{n > 0 && <span className="bar" style={{ display: 'block' }}><i style={{ width: `${(n / Math.max(1, total)) * 100}%`, background: short ? 'var(--rose)' : undefined }} /></span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <aside className="sa-aside">
          <div className="tile dark">
            <div className="lbl"><SaIcon name="list" size={15} />Summary</div>
            <div className="num">{total}<small>questions</small></div>
            <div className="sub">{duration} min · {SECURITY_META[security].label} security{total ? ` · ~${Math.round((duration * 60) / total)}s per question` : ''}</div>
            {chosen.length > 0 && (
              <div className="chips" style={{ marginTop: 12 }}>
                {chosen.map((s) => <span key={s} className="chip on-hero">{counts[s]} {s}</span>)}
              </div>
            )}
          </div>
          <div className="tile line">
            {touched && problems.length > 0 ? (
              problems.map((p) => <div key={p} className="sa-check bad"><SaIcon name="x" size={15} />{p}</div>)
            ) : (
              <>
                <div className={`sa-check ${title.trim().length >= 3 ? 'ok' : 'warn'}`}><SaIcon name={title.trim().length >= 3 ? 'check' : 'alert'} size={15} />Title</div>
                <div className={`sa-check ${chosen.length ? 'ok' : 'warn'}`}><SaIcon name={chosen.length ? 'check' : 'alert'} size={15} />{chosen.length} subject{chosen.length === 1 ? '' : 's'}</div>
                <div className={`sa-check ${over.length ? 'bad' : 'ok'}`}><SaIcon name={over.length ? 'x' : 'check'} size={15} />{over.length ? `Short: ${over.join(', ')}` : 'Enough questions in the bank'}</div>
              </>
            )}
            <ErrorList errors={errors} />
            <button className="btn dark block" style={{ marginTop: 12 }} onClick={create} disabled={busy}>{busy && <span className="spin" />}Create test</button>
            <p className="t2" style={{ marginTop: 8 }}>Inviting candidates to MCQ tests is free.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
