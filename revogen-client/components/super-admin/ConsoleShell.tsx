'use client';

// Bento console frame shared by the recruiter area and the super admin console:
// checks access once (the server re-checks every request), then renders the
// sidebar, mobile top bar, toasts and the page.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import '@/components/candidate/bento.css';
import './sa.css';
import { clearSession, getToken } from '@/lib/auth';
import { SaError } from './api';
import { SaIcon, ToastProvider } from './ui';

const THEME_KEY = 'bx_theme';

export interface Me { userId: string; email: string; role: string }
export interface NavItem { href: string; label: string; icon: string; match?: string[] }

const MeCtx = createContext<Me | null>(null);
export const useMe = () => useContext(MeCtx);

type Gate = { state: 'checking' } | { state: 'ok'; me: Me } | { state: 'denied'; message: string };

export default function ConsoleShell({ children, nav, home, label, gate: check, deniedMessage, sideExtra }: {
  children: ReactNode;
  nav: NavItem[];
  /** The section's home page (its nav item is active only on an exact match). */
  home: string;
  /** Shown under the brand name, e.g. "Recruiter". */
  label: string;
  /** Resolves the signed-in user, or throws SaError (401 → sign in again, 403 → denied). */
  gate: () => Promise<Me>;
  deniedMessage: string;
  /** Extra block above the sidebar footer (e.g. a credits balance). */
  sideExtra?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [gate, setGate] = useState<Gate>({ state: 'checking' });
  const [navPath, setNavPath] = useState<string | null>(null);
  const [dark, setDark] = useState<boolean | null>(null);
  const navOpen = navPath === pathname;

  useEffect(() => {
    const run = async () => {
      if (!getToken()) {
        router.replace(`/login?redirect=${encodeURIComponent(pathname || home)}`);
        return;
      }
      try {
        setGate({ state: 'ok', me: await check() });
      } catch (e) {
        if (e instanceof SaError && e.status === 401) {
          clearSession();
          router.replace(`/login?redirect=${encodeURIComponent(pathname || home)}`);
          return;
        }
        setGate({ state: 'denied', message: e instanceof SaError && e.status === 403 ? deniedMessage : (e as Error).message });
      }
    };
    run();
    // Checked once per visit; every API call is re-checked by the server anyway.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDark(document.documentElement.getAttribute('data-bx-theme') === 'dark'), 0);
    return () => clearTimeout(t);
  }, []);

  const toggleTheme = () => {
    const next = !(dark ?? false);
    document.documentElement.setAttribute('data-bx-theme', next ? 'dark' : 'light');
    try { localStorage.setItem(THEME_KEY, next ? 'dark' : 'light'); } catch { /* private mode */ }
    setDark(next);
  };

  const signOut = () => {
    clearSession();
    router.replace('/login');
  };

  if (gate.state === 'checking') {
    return <div className="bx sa-gate"><span className="spin" />Checking access…</div>;
  }
  if (gate.state === 'denied') {
    return (
      <div className="bx sa-gate">
        <span className="ico rose" style={{ width: 52, height: 52 }}><SaIcon name="shield" size={24} /></span>
        <h1>No access</h1>
        <p>{gate.message}</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/" className="btn">Home</Link>
          <button className="btn dark" onClick={signOut}>Sign in as someone else</button>
        </div>
      </div>
    );
  }

  const active = (n: NavItem) =>
    n.href === home ? pathname === home : [n.href, ...(n.match ?? [])].some((h) => pathname?.startsWith(h));

  return (
    <MeCtx.Provider value={gate.me}>
      <ToastProvider>
        <div className={`bx sa${navOpen ? ' nav-open' : ''}`}>
          <aside className="sa-side" aria-label="Main navigation">
            <Link href={home} className="sa-brand" onClick={() => setNavPath(null)}>
              <span className="sa-logo">R</span>
              <div>
                <b>Revogen</b>
                <span>{label}</span>
              </div>
            </Link>
            <nav className="sa-nav">
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className={active(n) ? 'on' : ''} aria-current={active(n) ? 'page' : undefined}
                  onClick={() => setNavPath(null)}>
                  <SaIcon name={n.icon} />{n.label}
                </Link>
              ))}
            </nav>
            {sideExtra && <div className="sa-side-extra">{sideExtra}</div>}
            <div className="sa-side-foot">
              <button className="sa-side-btn" onClick={toggleTheme} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
                <SaIcon name={dark ? 'sun' : 'moon'} />{dark ? 'Light mode' : 'Dark mode'}
              </button>
              <div className="sa-who" title={gate.me.email}>
                <span className="avatar">{gate.me.email[0]?.toUpperCase()}</span>
                <span className="sa-who-mail">{gate.me.email}</span>
              </div>
              <button className="sa-side-btn" onClick={signOut}><SaIcon name="out" />Sign out</button>
            </div>
          </aside>
          <div className="sa-scrim" onClick={() => setNavPath(null)} />
          <div className="sa-main">
            <header className="sa-top">
              <button className="sa-burger" aria-label="Open menu" aria-expanded={navOpen} onClick={() => setNavPath(navOpen ? null : pathname)}>
                <SaIcon name="menu" />
              </button>
              <b>Revogen · {label}</b>
            </header>
            <main className="sa-content">{children}</main>
          </div>
        </div>
      </ToastProvider>
    </MeCtx.Provider>
  );
}
