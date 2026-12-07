'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, errorMessages } from '@/components/recruiter/lib';
import { useCredits } from '@/components/recruiter/Shell';
import { Empty, ErrorList, Loading, SaIcon, useToast } from '@/components/super-admin/ui';

interface Pack { id: string; name: string; credits: number; bonusCredits: number; price: number; description?: string | null; isPopular: boolean }

export default function PacksPage() {
  const toast = useToast();
  const { balance } = useCredits();
  const [packs, setPacks] = useState<Pack[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    api<Pack[]>('/credits/packs').then((r) => setPacks(Array.isArray(r) ? r : [])).catch((e) => setErrors(errorMessages(e)));
  }, []);

  return (
    <div className="fade">
      <Link href="/admin/credits" className="sa-crumb"><SaIcon name="back" size={14} />Revo Credits</Link>
      <div className="sa-head">
        <div>
          <h1>Credit packs</h1>
          <p>You have {balance ?? '–'} credits. Bigger packs include bonus credits.</p>
        </div>
      </div>
      <div className="alert info" style={{ marginBottom: 12 }}>Online payment is being set up. Until then, contact the Revogen team to top up your account.</div>
      <ErrorList errors={errors} />
      {!packs && !errors.length ? <Loading /> : packs && packs.length === 0 ? (
        <div className="tile line"><Empty icon="coin" title="No packs available right now">Check back soon.</Empty></div>
      ) : (
        <div className="rc-choice" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(230px,1fr))' }}>
          {(packs ?? []).map((p) => {
            const total = p.credits + p.bonusCredits;
            return (
              <div key={p.id} className={p.isPopular ? 'on' : ''} style={{ cursor: 'default', position: 'relative' }}>
                {p.isPopular && <span className="chip dark" style={{ position: 'absolute', top: 14, right: 14 }}>Most popular</span>}
                <span className="ico lime"><SaIcon name="coin" size={20} /></span>
                <b>{p.name}</b>
                <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: '-.03em' }}>₹{p.price.toLocaleString('en-IN')}</div>
                <p>
                  {p.credits} credits{p.bonusCredits ? <> + <b style={{ color: 'var(--green)' }}>{p.bonusCredits} bonus</b></> : ''}
                  <br />≈ {Math.floor(total / 5)} Basic or {Math.floor(total / 10)} Pro coding invites
                  {total > 0 && <><br />₹{(p.price / total).toFixed(2)} per credit</>}
                </p>
                {p.description && <p>{p.description}</p>}
                <button className={`btn ${p.isPopular ? 'dark' : ''} block`} style={{ marginTop: 'auto' }} onClick={() => toast('Online payment is coming soon. Contact the Revogen team to top up.', 'info')}>Buy {total} credits</button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
