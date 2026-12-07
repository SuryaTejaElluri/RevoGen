'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/components/recruiter/lib';
import { SaIcon } from '@/components/super-admin/ui';

interface Problem { id: string; difficulty: string }

export default function QuestionBankHub() {
  const [mcq, setMcq] = useState<{ category: string; count: number }[] | null>(null);
  const [coding, setCoding] = useState<Problem[] | null>(null);

  useEffect(() => {
    api<{ category: string; count: number }[]>('/question-bank/stats').then((r) => setMcq(Array.isArray(r) ? r : [])).catch(() => setMcq([]));
    api<Problem[]>('/coding-question-bank').then((r) => setCoding(Array.isArray(r) ? r : [])).catch(() => setCoding([]));
  }, []);

  const mcqTotal = (mcq ?? []).reduce((n, c) => n + c.count, 0);
  const top = [...(mcq ?? [])].sort((a, b) => b.count - a.count).slice(0, 6);
  const maxTop = Math.max(1, ...top.map((t) => t.count));
  const diff = (d: string) => (coding ?? []).filter((p) => p.difficulty?.toUpperCase() === d).length;

  return (
    <div className="fade">
      <div className="sa-head">
        <div>
          <h1>Question bank</h1>
          <p>The shared pool your tests draw from. Browse what&apos;s available before you build a test.</p>
        </div>
      </div>
      <div className="grid sa-two" style={{ marginTop: 0, gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))' }}>
        <Link href="/admin/mcq-question-bank" className="tile line hov" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="tile-h" style={{ marginBottom: 0 }}>
            <span className="ico indigo"><SaIcon name="list" size={20} /></span>
            <span className="chip">{mcq ? `${mcqTotal} questions` : '…'}</span>
          </div>
          <div><h2 style={{ margin: 0, fontSize: 18 }}>MCQ bank</h2><p className="t2">Multiple-choice questions by subject. Add your own or edit existing ones.</p></div>
          <div>
            {top.map((c) => (
              <div key={c.category} className="sa-meter"><span>{c.category}</span><span className="bar"><i style={{ width: `${(c.count / maxTop) * 100}%` }} /></span><span className="v">{c.count}</span></div>
            ))}
            {mcq && !top.length && <p className="t2">No MCQ questions yet.</p>}
          </div>
          <span className="btn dark" style={{ alignSelf: 'flex-start', marginTop: 'auto' }}>Browse MCQs<SaIcon name="arrow" size={16} /></span>
        </Link>
        <Link href="/admin/coding-question-bank" className="tile line hov" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="tile-h" style={{ marginBottom: 0 }}>
            <span className="ico sky"><SaIcon name="code" size={20} /></span>
            <span className="chip">{coding ? `${coding.length} problems` : '…'}</span>
          </div>
          <div><h2 style={{ margin: 0, fontSize: 18 }}>Coding bank</h2><p className="t2">Programming problems with sample and hidden test cases, in five languages.</p></div>
          <div>
            {['EASY', 'MEDIUM', 'HARD'].map((d) => (
              <div key={d} className="sa-meter"><span>{d[0] + d.slice(1).toLowerCase()}</span>
                <span className="bar"><i style={{ width: `${coding?.length ? (diff(d) / coding.length) * 100 : 0}%`, background: d === 'EASY' ? 'var(--green)' : d === 'MEDIUM' ? 'var(--amber)' : 'var(--rose)' }} /></span>
                <span className="v">{diff(d)}</span></div>
            ))}
          </div>
          <span className="btn dark" style={{ alignSelf: 'flex-start', marginTop: 'auto' }}>Browse problems<SaIcon name="arrow" size={16} /></span>
        </Link>
      </div>
    </div>
  );
}
