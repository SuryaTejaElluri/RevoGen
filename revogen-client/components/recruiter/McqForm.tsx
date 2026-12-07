'use client';

// MCQ fields with live validation — the same rules as the server (question-bank/mcq-input.ts).
import { SaIcon } from '@/components/super-admin/ui';

export const LETTERS = ['A', 'B', 'C', 'D'] as const;
export type Letter = (typeof LETTERS)[number];
export interface McqValue { category: string; question: string; options: Record<Letter, string>; correct: Letter | '' }
export const EMPTY_MCQ: McqValue = { category: '', question: '', options: { A: '', B: '', C: '', D: '' }, correct: '' };
const LIMITS = { category: 60, question: 2000, option: 500 };

/** Field → message for everything that's wrong (empty object = valid). */
export function checkMcq(v: McqValue, withCategory: boolean): Record<string, string> {
  const e: Record<string, string> = {};
  if (withCategory) {
    const c = v.category.trim();
    if (!c) e.category = 'Subject is required.';
    else if (c.length > LIMITS.category) e.category = `At most ${LIMITS.category} characters.`;
    else if (!/^[\p{L}\p{N} .+#&/()_-]+$/u.test(c)) e.category = 'Use letters, numbers, spaces and . + # & / ( ) _ -';
  }
  if (v.question.trim().length < 5) e.question = 'At least 5 characters.';
  else if (v.question.length > LIMITS.question) e.question = `At most ${LIMITS.question} characters.`;
  const seen = new Map<string, Letter>();
  LETTERS.forEach((l) => {
    const t = v.options[l].trim();
    if (!t) e[l] = 'Required.';
    else if (t.length > LIMITS.option) e[l] = `At most ${LIMITS.option} characters.`;
    else if (seen.has(t.toLowerCase())) e[l] = `Same as option ${seen.get(t.toLowerCase())}.`;
    else seen.set(t.toLowerCase(), l);
  });
  if (!v.correct) e.correct = 'Mark the correct option.';
  return e;
}

/** Body for the API: options trimmed, answer sent as a letter. */
export const mcqBody = (v: McqValue, withCategory: boolean) => ({
  ...(withCategory ? { category: v.category.trim() } : {}),
  question: v.question.trim(),
  optionA: v.options.A.trim(),
  optionB: v.options.B.trim(),
  optionC: v.options.C.trim(),
  optionD: v.options.D.trim(),
  correctAnswer: v.correct,
});

/** Letter of the correct option for a stored question (answer stored as text or letter). */
export function letterOf(q: { optionA: string; optionB: string; optionC: string; optionD: string; correctAnswer: string }): Letter | '' {
  const i = [q.optionA, q.optionB, q.optionC, q.optionD].findIndex((o) => (o ?? '').trim() === (q.correctAnswer ?? '').trim());
  if (i >= 0) return LETTERS[i];
  const a = (q.correctAnswer ?? '').trim().toUpperCase();
  return (LETTERS as readonly string[]).includes(a) ? (a as Letter) : '';
}

export default function McqForm({ value, onChange, showErrors, withCategory, categories = [], idPrefix = 'mcq' }: {
  value: McqValue;
  onChange: (v: McqValue) => void;
  showErrors: boolean;
  withCategory: boolean;
  categories?: string[];
  idPrefix?: string;
}) {
  const errors = checkMcq(value, withCategory);
  const show = (k: string) => (showErrors ? errors[k] : undefined);
  return (
    <div className="sa-form">
      {withCategory && (
        <div className={`field${show('category') ? ' err' : ''}`}>
          <div className="lab"><label htmlFor={`${idPrefix}-cat`}>Subject</label><span className="hint">e.g. Java, SQL — practice tests match on this</span></div>
          <input id={`${idPrefix}-cat`} className="input" list={`${idPrefix}-cats`} value={value.category} onChange={(e) => onChange({ ...value, category: e.target.value })} placeholder="Java" />
          <datalist id={`${idPrefix}-cats`}>{categories.map((c) => <option key={c} value={c} />)}</datalist>
          {show('category') && <span className="msg">{show('category')}</span>}
        </div>
      )}
      <div className={`field${show('question') ? ' err' : ''}`}>
        <div className="lab"><label htmlFor={`${idPrefix}-q`}>Question</label><span className="count">{value.question.length}/{LIMITS.question}</span></div>
        <textarea id={`${idPrefix}-q`} className="input" rows={4} value={value.question} onChange={(e) => onChange({ ...value, question: e.target.value })}
          placeholder="Which keyword prevents a method from being overridden in Java?" />
        {show('question') && <span className="msg">{show('question')}</span>}
      </div>
      <div className="sa-form-2">
        {LETTERS.map((l) => (
          <div key={l} className={`field${show(l) ? ' err' : ''}`}>
            <div className="sa-opt">
              <button type="button" className={`sa-opt-l${value.correct === l ? ' on' : ''}`} onClick={() => onChange({ ...value, correct: l })}
                aria-pressed={value.correct === l} aria-label={`Mark option ${l} as correct`} title="Mark as correct">
                {value.correct === l ? <SaIcon name="check" size={16} /> : l}
              </button>
              <input className="input" value={value.options[l]} placeholder={`Option ${l}`} aria-label={`Option ${l}`}
                onChange={(e) => onChange({ ...value, options: { ...value.options, [l]: e.target.value } })} />
            </div>
            {show(l) && <span className="msg" style={{ paddingLeft: 44 }}>{show(l)}</span>}
          </div>
        ))}
      </div>
      {show('correct') ? <span className="msg" style={{ color: 'var(--rose)', fontSize: 13 }}>{show('correct')}</span>
        : <span className="t2" style={{ margin: 0 }}>Click a letter to mark the correct answer.</span>}
    </div>
  );
}
