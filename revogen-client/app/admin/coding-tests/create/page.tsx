'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, errorMessages, SECURITY_META } from '@/components/recruiter/lib';
import { Empty, ErrorList, Loading, SaIcon, SearchBox, useToast } from '@/components/super-admin/ui';

interface Problem { id: string; title: string; difficulty: string; category: string }
const DIFF_CHIP: Record<string, string> = { EASY: 'green', MEDIUM: 'amber', HARD: 'rose' };
const DIFF_MIN: Record<string, number> = { EASY: 15, MEDIUM: 25, HARD: 40 };
const DURATIONS = [30, 45, 60, 90, 120];
const cap = (s: string) => (s ? s[0] + s.slice(1).toLowerCase() : s);

export default function NewCodingTest() {
  const router = useRouter();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState(60);
  const [security, setSecurity] = useState<'BASIC' | 'PRO'>('BASIC');
  const [bank, setBank] = useState<Problem[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [diff, setDiff] = useState('');
  const [cat, setCat] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    api<Problem[]>('/coding-question-bank').then((r) => setBank(Array.isArray(r) ? r : [])).catch((e) => { setErrors(errorMessages(e)); setBank([]); });
  }, []);

  const byId = useMemo(() => new Map((bank ?? []).map((p) => [p.id, p])), [bank]);
  const categories = useMemo(() => [...new Set((bank ?? []).map((p) => p.category).filter(Boolean))].sort(), [bank]);
  const shown = (bank ?? []).filter((p) =>
    (!diff || p.difficulty?.toUpperCase() === diff) && (!cat || p.category === cat) && p.title.toLowerCase().includes(search.trim().toLowerCase()));
  const chosen = picked.map((id) => byId.get(id)).filter((p): p is Problem => !!p);
  const suggested = chosen.reduce((n, p) => n + (DIFF_MIN[p.difficulty?.toUpperCase()] ?? 20), 0);
  const mix = ['EASY', 'MEDIUM', 'HARD'].map((d) => [d, chosen.filter((p) => p.difficulty?.toUpperCase() === d).length] as const);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 20 ? p : [...p, id]));
  const move = (i: number, d: -1 | 1) => setPicked((p) => {
    const j = i + d;
    if (j < 0 || j >= p.length) return p;
    const n = [...p];
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  });

  const problems: string[] = [];
  if (title.trim().length < 3) problems.push('Give the test a title (at least 3 characters).');
  if (!chosen.length) problems.push('Pick at least one problem.');

  const create = async () => {
    setTouched(true);
    if (problems.length) return;
    setBusy(true);
    setErrors([]);
    try {
      const r = await api<{ codingTestId: string }>('/coding-tests', {
        method: 'POST',
        body: { title: title.trim(), description: description.trim(), duration, securityLevel: security, questionIds: picked },
      });
      toast('Coding test created. Invite candidates next.');
      router.push(`/admin/coding-tests/${r.codingTestId}/assign`);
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
          <h1>New coding test</h1>
          <p>Pick problems from the coding bank. Candidates solve them in a sandbox against visible and hidden test cases.</p>
        </div>
      </div>

      <div className="sa-editor">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
          <div className="tile line">
            <div className="tile-h"><h2>Details</h2></div>
            <div className="sa-form">
              <div className={`field${touched && title.trim().length < 3 ? ' err' : ''}`}>
                <div className="lab"><label htmlFor="c-title">Test title</label><span className="count">{title.length}/150</span></div>
                <input id="c-title" className="input" maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Backend engineer — coding round" />
                {touched && title.trim().length < 3 && <span className="msg">At least 3 characters.</span>}
              </div>
              <div className="field">
                <div className="lab"><label htmlFor="c-desc">Instructions for candidates <span className="hint">(optional)</span></label><span className="count">{description.length}/2000</span></div>
                <textarea id="c-desc" className="input" rows={3} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)}
                  placeholder="Solve as many problems as you can. Use any of the five languages. Partial solutions get partial credit." />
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
                  {chosen.length > 0 && suggested !== duration && (
                    <button type="button" className="btn sm ghost" onClick={() => setDuration(Math.min(300, suggested))}>Use suggested {suggested} min</button>
                  )}
                </div>
              </div>
              <div className="field">
                <label>Security</label>
                <div className="rc-choice" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))' }}>
                  {(['BASIC', 'PRO'] as const).map((lvl) => (
                    <button key={lvl} type="button" className={security === lvl ? 'on' : ''} onClick={() => setSecurity(lvl)} aria-pressed={security === lvl}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className={`chip ${SECURITY_META[lvl].chip}`}>{SECURITY_META[lvl].label}</span>
                        <b style={{ fontSize: 13 }}>{lvl === 'PRO' ? 10 : 5} credits / candidate</b>
                        {security === lvl && <SaIcon name="check" size={16} />}
                      </span>
                      <p>{SECURITY_META[lvl].hint}.</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="tile line">
            <div className="tile-h"><h2>Problems</h2><span className="t2">{picked.length}/20 picked</span></div>
            <div className="sa-toolbar">
              <SearchBox value={search} onChange={setSearch} placeholder="Search problems" label="Search problems" />
              <select className="input" value={diff} onChange={(e) => setDiff(e.target.value)} aria-label="Difficulty">
                <option value="">All difficulties</option><option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option>
              </select>
              <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
                <option value="">All categories</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            {!bank ? <Loading /> : shown.length === 0 ? (
              <Empty icon="code" title={bank.length ? 'No problems match' : 'The coding bank is empty'}>{bank.length ? 'Try other filters.' : 'A super admin needs to add coding problems first.'}</Empty>
            ) : (
              <div className="sa-table-wrap" style={{ maxHeight: 460, overflowY: 'auto' }}>
                <table className="sa-table">
                  <thead><tr><th style={{ width: 36 }}><span className="sr-only">Pick</span></th><th>Problem</th><th>Difficulty</th><th>Category</th></tr></thead>
                  <tbody>
                    {shown.map((p) => {
                      const on = picked.includes(p.id);
                      return (
                        <tr key={p.id} onClick={() => toggle(p.id)} style={{ cursor: 'pointer', background: on ? 'var(--bg)' : undefined }}>
                          <td><input type="checkbox" checked={on} onChange={() => toggle(p.id)} onClick={(e) => e.stopPropagation()} aria-label={`Pick ${p.title}`} style={{ accentColor: 'var(--ink)', width: 16, height: 16 }} /></td>
                          <td><b style={{ fontWeight: 500 }}>{p.title}</b></td>
                          <td><span className={`chip ${DIFF_CHIP[p.difficulty?.toUpperCase()] ?? ''}`}>{cap(p.difficulty)}</span></td>
                          <td className="t2">{p.category}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <aside className="sa-aside">
          <div className="tile dark">
            <div className="lbl"><SaIcon name="code" size={15} />Summary</div>
            <div className="num">{chosen.length}<small>problem{chosen.length === 1 ? '' : 's'}</small></div>
            <div className="sub">{duration} min · {SECURITY_META[security].label} · {security === 'PRO' ? 10 : 5} credits per candidate</div>
            <div className="chips" style={{ marginTop: 10 }}>
              {mix.map(([d, n]) => <span key={d} className="chip on-hero">{n} {cap(d)}</span>)}
            </div>
          </div>
          <div className="tile line">
            <div className="tile-h"><h3>Order</h3><span className="t2">as candidates see it</span></div>
            {chosen.length === 0 ? <p className="t2">Pick problems on the left.</p> : (
              <ol className="rc-order">
                {chosen.map((p, i) => (
                  <li key={p.id}>
                    <span className="rc-rank">{i + 1}</span>
                    <span className="grow" style={{ minWidth: 0 }}><span className="t1" style={{ fontSize: 13.5, display: 'block' }}>{p.title}</span></span>
                    <button className="sa-icon-btn" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><SaIcon name="up" size={14} /></button>
                    <button className="sa-icon-btn" aria-label="Move down" disabled={i === chosen.length - 1} onClick={() => move(i, 1)}><SaIcon name="down" size={14} /></button>
                    <button className="sa-icon-btn danger" aria-label={`Remove ${p.title}`} onClick={() => toggle(p.id)}><SaIcon name="x" size={14} /></button>
                  </li>
                ))}
              </ol>
            )}
            {touched && problems.map((p) => <div key={p} className="sa-check bad"><SaIcon name="x" size={15} />{p}</div>)}
            <ErrorList errors={errors} />
            <button className="btn dark block" style={{ marginTop: 12 }} onClick={create} disabled={busy}>{busy && <span className="spin" />}Create and invite</button>
          </div>
        </aside>
      </div>
    </div>
  );
}
