'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, errorMessages, SECURITY_META } from '@/components/recruiter/lib';
import { useCredits } from '@/components/recruiter/Shell';
import { ErrorList, SaIcon } from '@/components/super-admin/ui';

interface Estimate { requiredCredits: number; currentBalance: number; remainingBalance: number; enoughCredits: boolean }

export default function EstimatePage() {
  const { balance } = useCredits();
  const [level, setLevel] = useState<'BASIC' | 'PRO'>('BASIC');
  const [count, setCount] = useState(10);
  const [est, setEst] = useState<Estimate | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  // Ask the server (the source of truth for prices) shortly after inputs settle.
  useEffect(() => {
    if (!Number.isInteger(count) || count < 1) return;
    const t = setTimeout(() => {
      api<Estimate>('/credits/estimate', { method: 'POST', body: { securityLevel: level, candidateCount: count } })
        .then((r) => { setEst(r); setErrors([]); })
        .catch((e) => setErrors(errorMessages(e)));
    }, 250);
    return () => clearTimeout(t);
  }, [level, count]);

  const per = level === 'PRO' ? 10 : 5;
  const shortBy = est && !est.enoughCredits ? est.requiredCredits - est.currentBalance : 0;

  return (
    <div className="fade" style={{ maxWidth: 900 }}>
      <Link href="/admin/credits" className="sa-crumb"><SaIcon name="back" size={14} />Revo Credits</Link>
      <div className="sa-head">
        <div>
          <h1>Estimate cost</h1>
          <p>See how many credits a coding test round needs before you invite. MCQ tests are free.</p>
        </div>
      </div>
      <div className="grid sa-two" style={{ marginTop: 0 }}>
        <div className="tile line">
          <div className="sa-form">
            <div className="field">
              <label>Security level</label>
              <div className="rc-choice" style={{ gridTemplateColumns: '1fr 1fr' }}>
                {(['BASIC', 'PRO'] as const).map((l) => (
                  <button key={l} type="button" className={level === l ? 'on' : ''} onClick={() => setLevel(l)} aria-pressed={level === l}>
                    <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className={`chip ${SECURITY_META[l].chip}`}>{SECURITY_META[l].label}</span><b style={{ fontSize: 13 }}>{l === 'PRO' ? 10 : 5} credits</b></span>
                    <p>{SECURITY_META[l].hint}.</p>
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <div className="lab"><label htmlFor="est-n">Candidates</label><span className="count">1–1000</span></div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input type="range" min={1} max={200} value={Math.min(count, 200)} onChange={(e) => setCount(Number(e.target.value))} style={{ flex: 1, accentColor: 'var(--ink)' }} aria-label="Candidates slider" />
                <input id="est-n" className="input" type="number" min={1} max={1000} value={count} style={{ width: 100 }}
                  onChange={(e) => setCount(Math.max(1, Math.min(1000, Math.round(Number(e.target.value) || 1))))} />
              </div>
            </div>
          </div>
          <ErrorList errors={errors} />
        </div>
        <div className={`tile ${est && !est.enoughCredits ? 'rose' : 'dark'}`}>
          <div className="lbl"><SaIcon name="coin" size={15} />You&apos;ll need</div>
          <div className="num">{est?.requiredCredits ?? count * per}<small>credits</small></div>
          <div className="sub">{count} candidate{count === 1 ? '' : 's'} × {per} credits</div>
          <div className="rc-stats" style={{ marginTop: 16 }}>
            <div className="rc-stat" style={{ background: 'rgba(255,255,255,.08)' }}><p className="t2" style={{ color: 'inherit', opacity: .75 }}>Balance</p><b>{est?.currentBalance ?? balance ?? '–'}</b></div>
            <div className="rc-stat" style={{ background: 'rgba(255,255,255,.08)' }}><p className="t2" style={{ color: 'inherit', opacity: .75 }}>After invites</p><b>{est?.remainingBalance ?? '–'}</b></div>
          </div>
          {est && (est.enoughCredits
            ? <p style={{ marginTop: 14, marginBottom: 0 }}><SaIcon name="check" size={15} /> You have enough credits for this round.</p>
            : <>
                <p style={{ marginTop: 14 }}>You&apos;re {shortBy} credits short.</p>
                <Link href="/admin/credits/packs" className="btn lime">Buy credits</Link>
              </>)}
        </div>
      </div>
    </div>
  );
}
