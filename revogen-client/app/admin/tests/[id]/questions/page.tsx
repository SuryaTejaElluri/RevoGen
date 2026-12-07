'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, errorMessages, qs, SECURITY_META } from '@/components/recruiter/lib';
import McqForm, { checkMcq, EMPTY_MCQ, LETTERS, letterOf, mcqBody, type McqValue } from '@/components/recruiter/McqForm';
import { Confirm, Empty, ErrorList, Loading, Modal, SaIcon, SearchBox, useDebounced, useToast } from '@/components/super-admin/ui';

interface Q { id: string; question: string; optionA: string; optionB: string; optionC: string; optionD: string; correctAnswer: string }
interface TestFull {
  id: string; title: string; duration: number; securityLevel: string; isPractice: boolean; createdAt: string;
  modules: { id: string; module: string; questionCount: number }[];
  questions: Q[];
  _count: { invitations: number; attempts: number };
}
interface BankQ extends Q { category: string }

export default function ManageTestPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const [test, setTest] = useState<TestFull | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [fromBank, setFromBank] = useState(false);
  const [removing, setRemoving] = useState<Q | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setTest(await api<TestFull>(`/tests/${id}/manage`));
      setErrors([]);
    } catch (e) {
      setErrors(errorMessages(e));
    }
  }, [id]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (test?.questions ?? []).map((x, i) => ({ ...x, n: i + 1 }))
      .filter((x) => !q || [x.question, x.optionA, x.optionB, x.optionC, x.optionD].some((t) => t.toLowerCase().includes(q)));
  }, [test, search]);

  const remove = async () => {
    if (!removing) return;
    setRemoveBusy(true);
    try {
      await api(`/tests/${id}/questions/${removing.id}`, { method: 'DELETE' });
      toast('Question removed from this test.');
      setRemoving(null);
      load();
    } catch (e) {
      toast(errorMessages(e).join(' '), 'bad');
    } finally {
      setRemoveBusy(false);
    }
  };

  if (!test) {
    return errors.length ? (
      <div><Link href="/admin/tests" className="sa-crumb"><SaIcon name="back" size={14} />Tests</Link><ErrorList errors={errors} /></div>
    ) : <Loading label="Loading test…" />;
  }

  const sec = SECURITY_META[test.securityLevel] ?? SECURITY_META.BASIC;

  return (
    <div className="fade">
      <Link href="/admin/tests?type=mcq" className="sa-crumb"><SaIcon name="back" size={14} />Tests</Link>
      <div className="sa-head">
        <div>
          <h1>{test.title}</h1>
          <div className="chips" style={{ marginTop: 8 }}>
            <span className="chip indigo">MCQ</span>
            <span className={`chip ${sec.chip}`} title={sec.hint}>{sec.label} security</span>
            <span className="chip"><SaIcon name="clock" size={12} />{test.duration} min</span>
            {test.isPractice && <span className="chip amber">Practice</span>}
          </div>
        </div>
        <div className="act">
          <Link href={`/admin/tests/${id}/results`} className="btn"><SaIcon name="chart" size={16} />Results</Link>
          <Link href={`/admin/tests/${id}/invite`} className="btn dark"><SaIcon name="mail" size={16} />Invite candidates</Link>
        </div>
      </div>

      <div className="grid sa-kpis">
        <div className="tile dark"><div className="lbl"><SaIcon name="list" size={15} />Questions</div><div className="num">{test.questions.length}</div><div className="sub">~{test.questions.length ? Math.round((test.duration * 60) / test.questions.length) : 0}s each</div></div>
        <div className="tile indigo"><div className="lbl"><SaIcon name="mail" size={15} />Invited</div><div className="num">{test._count.invitations}</div><div className="sub">candidates</div></div>
        <div className="tile lime"><div className="lbl"><SaIcon name="check" size={15} />Attempts</div><div className="num">{test._count.attempts}</div><div className="sub">submitted</div></div>
        <div className="tile amber"><div className="lbl"><SaIcon name="grid" size={15} />Subjects</div><div className="num">{test.modules.length}</div>
          <div className="sub">{test.modules.map((m) => `${m.questionCount} ${m.module}`).join(' · ') || 'Hand-picked questions'}</div></div>
      </div>

      {test._count.attempts > 0 && (
        <div className="alert info" style={{ marginTop: 12 }}>
          {test._count.attempts} candidate{test._count.attempts === 1 ? ' has' : 's have'} already taken this test. Changes apply only to attempts from now on, so scores may not be comparable.
        </div>
      )}

      <div className="tile line" style={{ marginTop: 12 }}>
        <div className="sa-toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Search questions and options" label="Search questions" />
          <span className="grow" />
          <button className="btn" onClick={() => setFromBank(true)}><SaIcon name="list" size={16} />Add from bank</button>
          <button className="btn dark" onClick={() => setAdding(true)}><SaIcon name="plus" size={16} />New question</button>
        </div>
        {test.questions.length === 0 ? (
          <Empty title="Add questions to this test" action={<button className="btn dark" onClick={() => setFromBank(true)}><SaIcon name="list" size={16} />Add from bank</button>}>
            Pick questions from the shared bank or write your own. Candidates can&apos;t start a test with no questions.
          </Empty>
        ) : shown.length === 0 ? <Empty title="No questions match">Try another search.</Empty> : (
          <ol className="rc-qlist">
            {shown.map((q) => {
              const correct = letterOf(q);
              return (
                <li key={q.id}>
                  <div className="rc-q-h">
                    <span className="chip">Q{q.n}</span>
                    <p>{q.question}</p>
                    <button className="sa-icon-btn danger" aria-label={`Remove question ${q.n}`} title="Remove from test" onClick={() => setRemoving(q)}><SaIcon name="trash" size={16} /></button>
                  </div>
                  <div className="rc-q-opts">
                    {LETTERS.map((l) => {
                      const text = q[`option${l}` as 'optionA'];
                      return (
                        <div key={l} className={l === correct ? 'right' : ''}>
                          <span className="pt-l">{l}</span><span>{text}</span>{l === correct && <SaIcon name="check" size={15} />}
                        </div>
                      );
                    })}
                  </div>
                  {!correct && <p className="t2" style={{ color: 'var(--rose)' }}>No option matches the stored answer “{q.correctAnswer}”. Remove and re-add this question.</p>}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {adding && <AddQuestion testId={id} onClose={() => setAdding(false)} onAdded={() => { load(); }} />}
      {fromBank && <AddFromBank testId={id} existing={test.questions} onClose={() => setFromBank(false)} onAdded={load} />}
      {removing && (
        <Confirm title="Remove this question?" tone="danger" action="Remove" busy={removeBusy} onConfirm={remove} onClose={() => setRemoving(null)}
          body={<><p>“{removing.question.slice(0, 160)}{removing.question.length > 160 ? '…' : ''}”</p><p className="t2">It stays in the question bank; it&apos;s only removed from this test.</p></>} />
      )}
    </div>
  );
}

function AddQuestion({ testId, onClose, onAdded }: { testId: string; onClose: () => void; onAdded: () => void }) {
  const toast = useToast();
  const [value, setValue] = useState<McqValue>(EMPTY_MCQ);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const save = async (again: boolean) => {
    setTouched(true);
    if (Object.keys(checkMcq(value, false)).length) return;
    setBusy(true);
    setErrors([]);
    try {
      await api(`/tests/${testId}/questions`, { method: 'POST', body: mcqBody(value, false) });
      toast('Question added.');
      onAdded();
      if (again) { setValue(EMPTY_MCQ); setTouched(false); } else onClose();
    } catch (e) {
      setErrors(errorMessages(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal wide title="New question for this test" onClose={onClose} footer={
      <>
        <span className="t2" style={{ marginRight: 'auto', alignSelf: 'center' }}>Only added to this test, not the shared bank.</span>
        <button className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button className="btn" onClick={() => save(true)} disabled={busy}>Save and add another</button>
        <button className="btn dark" onClick={() => save(false)} disabled={busy}>{busy && <span className="spin" />}Add question</button>
      </>
    }>
      <McqForm value={value} onChange={setValue} showErrors={touched} withCategory={false} idPrefix="tq" />
      <ErrorList errors={errors} />
    </Modal>
  );
}

function AddFromBank({ testId, existing, onClose, onAdded }: { testId: string; existing: Q[]; onClose: () => void; onAdded: () => void }) {
  const toast = useToast();
  const [cats, setCats] = useState<{ category: string; count: number }[]>([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [items, setItems] = useState<BankQ[] | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const inTest = useMemo(() => new Set(existing.map((q) => q.question.trim().toLowerCase())), [existing]);

  useEffect(() => {
    api<{ category: string; count: number }[]>('/question-bank/stats').then((r) => setCats(Array.isArray(r) ? r : [])).catch(() => undefined);
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    api<BankQ[]>(`/question-bank${qs({ category })}`, { signal: ctrl.signal })
      .then((r) => { setItems(Array.isArray(r) ? r : []); setErrors([]); })
      .catch((e) => { if ((e as Error)?.name !== 'AbortError') setErrors(errorMessages(e)); });
    return () => ctrl.abort();
  }, [category]);

  const visible = (items ?? []).filter((q) => !debounced.trim() || q.question.toLowerCase().includes(debounced.trim().toLowerCase())).slice(0, 60);

  const add = async (q: BankQ) => {
    setBusyId(q.id);
    try {
      await api(`/tests/${testId}/questions-bank/${q.id}`, { method: 'POST' });
      setAdded((s) => new Set(s).add(q.id));
      onAdded();
    } catch (e) {
      toast(errorMessages(e).join(' '), 'bad');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal wide title="Add questions from the bank" onClose={onClose} footer={
      <><span className="t2" style={{ marginRight: 'auto', alignSelf: 'center' }}>{added.size} added</span><button className="btn dark" onClick={onClose}>Done</button></>
    }>
      <div className="sa-toolbar" style={{ marginTop: -4 }}>
        <SearchBox value={search} onChange={setSearch} placeholder="Search questions" label="Search bank" />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Subject">
          <option value="">All subjects</option>
          {cats.map((c) => <option key={c.category} value={c.category}>{c.category} ({c.count})</option>)}
        </select>
      </div>
      <ErrorList errors={errors} />
      {!items ? <Loading /> : visible.length === 0 ? <Empty title="No questions found">Try another subject or search.</Empty> : (
        <div className="rows" style={{ maxHeight: 420, overflowY: 'auto' }}>
          {visible.map((q) => {
            const done = added.has(q.id) || inTest.has(q.question.trim().toLowerCase());
            return (
              <div key={q.id} className="row" style={{ alignItems: 'flex-start' }}>
                <span className="chip">{q.category}</span>
                <div className="grow"><p style={{ margin: 0, fontSize: 14 }}>{q.question}</p></div>
                {done ? <span className="chip green"><SaIcon name="check" size={12} />In test</span> : (
                  <button className="btn sm" onClick={() => add(q)} disabled={busyId === q.id}>{busyId === q.id ? <span className="spin" /> : <SaIcon name="plus" size={14} />}Add</button>
                )}
              </div>
            );
          })}
          {(items?.length ?? 0) > 60 && <p className="t2" style={{ padding: '10px 0' }}>Showing the first 60. Search or pick a subject to narrow it down.</p>}
        </div>
      )}
    </Modal>
  );
}
