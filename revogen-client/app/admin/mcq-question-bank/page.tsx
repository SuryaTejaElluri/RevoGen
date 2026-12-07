'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, errorMessages, fmtDate, qs } from '@/components/recruiter/lib';
import { LETTERS, letterOf } from '@/components/recruiter/McqForm';
import { Confirm, Empty, ErrorList, Loading, SaIcon, SearchBox, useDebounced, useToast } from '@/components/super-admin/ui';

interface Q { id: string; category: string; question: string; optionA: string; optionB: string; optionC: string; optionD: string; correctAnswer: string; createdAt: string }
const PAGE = 25;

export default function McqBankPage() {
  const toast = useToast();
  const [cats, setCats] = useState<{ category: string; count: number }[]>([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [items, setItems] = useState<Q[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [limit, setLimit] = useState(PAGE);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Q | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, stats] = await Promise.all([
        api<Q[]>(`/question-bank${qs({ category })}`),
        api<{ category: string; count: number }[]>('/question-bank/stats'),
      ]);
      setItems(Array.isArray(list) ? list : []);
      setCats(Array.isArray(stats) ? [...stats].sort((a, b) => a.category.localeCompare(b.category)) : []);
      setErrors([]);
    } catch (e) {
      setErrors(errorMessages(e));
    }
  }, [category]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  const shown = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return (items ?? []).filter((x) => !q || [x.question, x.optionA, x.optionB, x.optionC, x.optionD].some((t) => t.toLowerCase().includes(q)));
  }, [items, debounced]);

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/question-bank/${deleting.id}`, { method: 'DELETE' });
      toast('Question deleted from the bank.');
      setDeleting(null);
      load();
    } catch (e) {
      toast(errorMessages(e).join(' '), 'bad');
    } finally {
      setBusy(false);
    }
  };

  const total = cats.reduce((n, c) => n + c.count, 0);

  return (
    <div className="fade">
      <Link href="/admin/question-bank" className="sa-crumb"><SaIcon name="back" size={14} />Question bank</Link>
      <div className="sa-head">
        <div>
          <h1>MCQ bank</h1>
          <p>{total} questions across {cats.length} subjects. Shared with every recruiter, so edit with care.</p>
        </div>
        <div className="act"><Link href="/admin/questions/new" className="btn dark"><SaIcon name="plus" size={16} />Add question</Link></div>
      </div>

      <div className="tile line">
        <div className="sa-toolbar">
          <SearchBox value={search} onChange={(v) => { setSearch(v); setLimit(PAGE); }} placeholder="Search questions and options" label="Search MCQ bank" />
          <select className="input" value={category} onChange={(e) => { setCategory(e.target.value); setLimit(PAGE); }} aria-label="Subject">
            <option value="">All subjects</option>
            {cats.map((c) => <option key={c.category} value={c.category}>{c.category} ({c.count})</option>)}
          </select>
        </div>
        <ErrorList errors={errors} />
        {!items ? <Loading /> : shown.length === 0 ? (
          <Empty title={items.length ? 'No questions match' : 'No questions here yet'} action={<Link href="/admin/questions/new" className="btn dark"><SaIcon name="plus" size={16} />Add question</Link>}>
            {items.length ? 'Try another search or subject.' : 'Add the first question for this subject.'}
          </Empty>
        ) : (
          <>
            <ol className="rc-qlist">
              {shown.slice(0, limit).map((q) => {
                const correct = letterOf(q);
                const isOpen = expanded === q.id;
                return (
                  <li key={q.id}>
                    <div className="rc-q-h">
                      <span className="chip">{q.category}</span>
                      <p style={{ cursor: 'pointer' }} onClick={() => setExpanded(isOpen ? null : q.id)}>{q.question}</p>
                      <button className="sa-icon-btn" aria-label={isOpen ? 'Hide options' : 'Show options'} aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : q.id)}><SaIcon name={isOpen ? 'up' : 'down'} size={16} /></button>
                      <Link href={`/admin/questions/${q.id}/edit`} className="sa-icon-btn" aria-label="Edit question" title="Edit"><SaIcon name="edit" size={16} /></Link>
                      <button className="sa-icon-btn danger" aria-label="Delete question" title="Delete" onClick={() => setDeleting(q)}><SaIcon name="trash" size={16} /></button>
                    </div>
                    {isOpen && (
                      <>
                        <div className="rc-q-opts">
                          {LETTERS.map((l) => (
                            <div key={l} className={l === correct ? 'right' : ''}><span className="pt-l">{l}</span><span>{q[`option${l}` as 'optionA']}</span>{l === correct && <SaIcon name="check" size={15} />}</div>
                          ))}
                        </div>
                        <p className="t2">Added {fmtDate(q.createdAt)}</p>
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
            {shown.length > limit && (
              <div style={{ textAlign: 'center', marginTop: 12 }}>
                <button className="btn" onClick={() => setLimit((n) => n + PAGE)}>Show more ({shown.length - limit} left)</button>
              </div>
            )}
          </>
        )}
      </div>

      {deleting && (
        <Confirm title="Delete from the bank?" tone="danger" action="Delete" busy={busy} onConfirm={remove} onClose={() => setDeleting(null)}
          body={<><p>“{deleting.question.slice(0, 160)}{deleting.question.length > 160 ? '…' : ''}”</p><p className="t2">Tests that already include it keep their copy, but it won&apos;t be drawn for new tests or practice.</p></>} />
      )}
    </div>
  );
}
