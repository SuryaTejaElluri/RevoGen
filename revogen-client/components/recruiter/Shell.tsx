'use client';

// Recruiter area frame: the shared Bento console with recruiter navigation and a
// live Revo Credits balance (pages call useCredits().refresh() after spending).
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import ConsoleShell, { type Me, type NavItem } from '@/components/super-admin/ConsoleShell';
import { api, SaError } from '@/components/super-admin/api';
import { SaIcon } from '@/components/super-admin/ui';
import './rc.css';

export { useMe } from '@/components/super-admin/ConsoleShell';

const NAV: NavItem[] = [
  { href: '/admin', label: 'Dashboard', icon: 'grid' },
  { href: '/admin/tests', label: 'Tests', icon: 'list', match: ['/admin/coding-tests'] },
  { href: '/admin/Create_Tests', label: 'Create test', icon: 'plus', match: ['/admin/tests/new', '/admin/coding-tests/create'] },
  { href: '/admin/question-bank', label: 'Question bank', icon: 'code', match: ['/admin/mcq-question-bank', '/admin/coding-question-bank', '/admin/questions'] },
  { href: '/admin/credits', label: 'Revo Credits', icon: 'coin' },
];

interface Credits { balance: number | null; refresh: () => void }
const CreditsCtx = createContext<Credits>({ balance: null, refresh: () => undefined });
export const useCredits = () => useContext(CreditsCtx);

/** Recruiters and super admins may use the recruiter area. */
async function recruiterGate(): Promise<Me> {
  const me = await api<Me>('/users/profile');
  if (me.role !== 'ADMIN' && me.role !== 'SUPER_ADMIN') throw new SaError(403, ['Recruiters only']);
  return me;
}

function CreditsBadge({ balance }: { balance: number | null }) {
  const low = balance !== null && balance < 10;
  return (
    <Link href="/admin/credits" className={`rc-credits${low ? ' low' : ''}`}>
      <SaIcon name="coin" size={16} />
      <span className="grow">
        <b>{balance ?? '—'}</b> credits
        <small>{low ? 'Running low — top up' : 'Balance'}</small>
      </span>
      <SaIcon name="arrow" size={14} />
    </Link>
  );
}

export default function RecruiterShell({ children }: { children: ReactNode }) {
  const [balance, setBalance] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    api<{ balance: number }>('/credits')
      .then((r) => { if (alive) setBalance(r.balance); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [tick]);

  return (
    <CreditsCtx.Provider value={{ balance, refresh }}>
      <ConsoleShell nav={NAV} home="/admin" label="Recruiter" gate={recruiterGate}
        deniedMessage="This area is for recruiters. Sign in with a recruiter account to manage tests."
        sideExtra={<CreditsBadge balance={balance} />}>
        {children}
      </ConsoleShell>
    </CreditsCtx.Provider>
  );
}
