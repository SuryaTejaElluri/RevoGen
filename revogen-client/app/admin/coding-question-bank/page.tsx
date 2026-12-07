'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, errorMessages } from '@/components/recruiter/lib';
import { Empty, ErrorList, Loading, SaIcon, SearchBox } from '@/components/super-admin/ui';

interface Problem { id: string; title: string; category: string; difficulty: string; createdAt: string }
interface TestCase { id: string; input: string; expectedOutput: string; explanation: string | null; isHidden: boolean }
interface ProblemFull extends Problem {
  slug: string; description: string; inputFormat: string | null; outputFormat: string | null; constraints: string | null;
  starterCodes: Record<string, string> | null; outputValidator?: string; testCases: TestCase[];
}
const DIFF_CHIP: Record<string, string> = { EASY: 'green', MEDIUM: 'amber', HARD: 'rose' };
const LANG: Record<string, string> = { python: 'Python', javascript: 'JavaScript', java: 'Java', cpp: 'C++', c: 'C' };
const CHECK: Record<string, string> = { EXACT: 'Exact output', IGNORE_ORDER: 'Any order', SET_COMPARE: 'Set (duplicates ignored)', FLOAT_COMPARE: 'Decimal tolerance', CUSTOM: 'Lenient (spacing and case ignored)' };
const cap = (s: string) => (s ? s[0] + s.slice(1).toLowerCase() : s);

export default function CodingBankPage() {
  const [items, setItems] = useState<Problem[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [diff, setDiff] = useState('');
  const [cat, setCat] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    api<Problem[]>('/coding-question-bank').then((r) => setItems(Array.isArray(r) ? r : [])).catch((e) => setErrors(errorMessages(e)));
  }, []);

  const categories = useMemo(() => [...new Set((items ?? []).map((p) => p.category).filter(Boolean))].sort(), [items]);
  const shown = (items ?? []).filter((p) => (!diff || p.difficulty?.toUpperCase() === diff) && (!cat || p.category === cat) && p.title.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="fade">
      <Link href="/admin/question-bank" className="sa-crumb"><SaIcon name="back" size={14} />Question bank</Link>
      <div className="sa-head">
        <div>
          <h1>Coding bank</h1>
          <p>{items?.length ?? 0} problems you can use in coding tests. New problems are added by the Revogen team.</p>
        </div>
        <div className="act"><Link href="/admin/coding-tests/create" className="btn dark"><SaIcon name="plus" size={16} />New coding test</Link></div>
      </div>
      <div className="tile line">
        <div className="sa-toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Search problems" label="Search coding bank" />
          <select className="input" value={diff} onChange={(e) => setDiff(e.target.value)} aria-label="Difficulty">
            <option value="">All difficulties</option><option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option>
          </select>
          <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
            <option value="">All categories</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <ErrorList errors={errors} />
        {!items ? <Loading /> : shown.length === 0 ? <Empty icon="code" title={items.length ? 'No problems match' : 'No problems yet'}>{items.length ? 'Try other filters.' : 'Check back soon.'}</Empty> : (
          <div className="rc-cards">
            {shown.map((p) => (
              <button key={p.id} className="rc-card" onClick={() => setOpenId(p.id)}>
                <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span className={`chip ${DIFF_CHIP[p.difficulty?.toUpperCase()] ?? ''}`}>{cap(p.difficulty)}</span>
                  <span className="chip">{p.category}</span>
                </span>
                <b>{p.title}</b>
                <span className="t2" style={{ margin: 0 }}>View problem →</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {openId && <ProblemDrawer id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function ProblemDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const [p, setP] = useState<ProblemFull | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [lang, setLang] = useState<string | null>(null);

  useEffect(() => {
    api<ProblemFull>(`/coding-question-bank/${id}`).then((r) => { setP(r); setLang(Object.keys(r?.starterCodes ?? {})[0] ?? null); }).catch((e) => setErrors(errorMessages(e)));
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [id, onClose]);

  const samples = (p?.testCases ?? []).filter((t) => !t.isHidden);
  const hidden = (p?.testCases ?? []).length - samples.length;

  return (
    <>
      <div className="rc-drawer-bg" onClick={onClose} />
      <aside className="rc-drawer" role="dialog" aria-modal="true" aria-label={p?.title ?? 'Problem'}>
        <div className="rc-drawer-h">
          <span className="ico sky" style={{ width: 32, height: 32 }}><SaIcon name="code" size={16} /></span>
          <h2>{p?.title ?? 'Loading…'}</h2>
          <button className="sa-x" aria-label="Close" onClick={onClose}><SaIcon name="x" /></button>
        </div>
        <div className="rc-drawer-b">
          <ErrorList errors={errors} />
          {!p && !errors.length && <Loading />}
          {p && (
            <>
              <div className="chips">
                <span className={`chip ${DIFF_CHIP[p.difficulty?.toUpperCase()] ?? ''}`}>{cap(p.difficulty)}</span>
                <span className="chip">{p.category}</span>
                <span className="chip">{samples.length} sample · {hidden} hidden test{hidden === 1 ? '' : 's'}</span>
                {p.outputValidator && <span className="chip" title="How output is checked">{CHECK[p.outputValidator] ?? p.outputValidator}</span>}
              </div>
              <div className="tile line rc-problem-b" style={{ borderTop: 0 }}>
                <p className="txt" style={{ marginTop: 0 }}>{p.description}</p>
                {p.inputFormat && <><h4>Input format</h4><p className="txt">{p.inputFormat}</p></>}
                {p.outputFormat && <><h4>Output format</h4><p className="txt">{p.outputFormat}</p></>}
                {p.constraints && <><h4>Constraints</h4><p className="txt">{p.constraints}</p></>}
                {samples.map((t, i) => (
                  <div key={t.id}>
                    <h4>Example {i + 1}</h4>
                    <div className="sa-form-2">
                      <div><div className="t2" style={{ margin: '0 0 4px' }}>Input</div><pre className="rc-pre">{t.input || ' '}</pre></div>
                      <div><div className="t2" style={{ margin: '0 0 4px' }}>Output</div><pre className="rc-pre">{t.expectedOutput || ' '}</pre></div>
                    </div>
                    {t.explanation && <p className="t2">{t.explanation}</p>}
                  </div>
                ))}
              </div>
              {lang && (
                <div className="tile line">
                  <div className="tile-h"><h3 style={{ margin: 0 }}>Starter code</h3></div>
                  <div className="sa-lang-tabs">
                    {Object.keys(p.starterCodes ?? {}).map((l) => <button key={l} className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>{LANG[l] ?? l}</button>)}
                  </div>
                  <pre className="rc-code">{p.starterCodes?.[lang]}</pre>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </>
  );
}
