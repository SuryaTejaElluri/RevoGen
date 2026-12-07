'use client';

// Add or edit a question in the shared MCQ bank (recruiter area).
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, errorMessages } from './lib';
import McqForm, { checkMcq, EMPTY_MCQ, letterOf, mcqBody, type McqValue } from './McqForm';
import { ErrorList, Loading, SaIcon, useToast } from '@/components/super-admin/ui';

interface Q { id: string; category: string; question: string; optionA: string; optionB: string; optionC: string; optionD: string; correctAnswer: string }

export default function McqEditPage({ id }: { id?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState<McqValue | null>(id ? null : EMPTY_MCQ);
  const [cats, setCats] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    api<{ category: string }[]>('/question-bank/stats').then((r) => setCats((r ?? []).map((c) => c.category))).catch(() => undefined);
    if (!id) return;
    api<Q | null>(`/question-bank/${id}`)
      .then((q) => {
        if (!q) { setErrors(['This question no longer exists.']); return; }
        setValue({ category: q.category, question: q.question, options: { A: q.optionA, B: q.optionB, C: q.optionC, D: q.optionD }, correct: letterOf(q) });
      })
      .catch((e) => setErrors(errorMessages(e)));
  }, [id]);

  const save = async (again: boolean) => {
    if (!value) return;
    setTouched(true);
    if (Object.keys(checkMcq(value, true)).length) return;
    setBusy(true);
    setErrors([]);
    try {
      await api(id ? `/question-bank/${id}` : '/question-bank', { method: id ? 'PATCH' : 'POST', body: mcqBody(value, true) });
      toast(id ? 'Question updated.' : 'Question added to the bank.');
      if (again) { setValue({ ...EMPTY_MCQ, category: value.category }); setTouched(false); }
      else router.push('/admin/mcq-question-bank');
    } catch (e) {
      setErrors(errorMessages(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fade" style={{ maxWidth: 860 }}>
      <Link href="/admin/mcq-question-bank" className="sa-crumb"><SaIcon name="back" size={14} />MCQ bank</Link>
      <div className="sa-head">
        <div>
          <h1>{id ? 'Edit question' : 'Add a question'}</h1>
          <p>Questions in the bank are shared with every recruiter and used by practice tests with the same subject.</p>
        </div>
      </div>
      {!value ? (errors.length ? <ErrorList errors={errors} /> : <Loading />) : (
        <div className="tile line">
          <McqForm value={value} onChange={setValue} showErrors={touched} withCategory categories={cats} idPrefix="bq" />
          <ErrorList errors={errors} />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16, flexWrap: 'wrap' }}>
            <Link href="/admin/mcq-question-bank" className="btn">Cancel</Link>
            {!id && <button className="btn" onClick={() => save(true)} disabled={busy}>Save and add another</button>}
            <button className="btn dark" onClick={() => save(false)} disabled={busy}>{busy && <span className="spin" />}{id ? 'Save changes' : 'Add question'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
