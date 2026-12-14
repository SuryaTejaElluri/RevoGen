'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { API_BASE_URL } from '@/lib/api';
import { setSession } from '@/lib/auth';
import AuthShell, { AuthIcon } from '@/components/auth/AuthShell';
import GoogleSoon from '@/components/auth/GoogleSoon';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || null;
  const justRegistered = searchParams.get('registered') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const login = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.message || 'Login failed. Check your credentials.'); return; }
      setSession(data.access_token);
      // Honor redirect param for candidates; admins always go to their panel
      if (data.role === 'SUPER_ADMIN') router.push('/pro-admin');
      else if (data.role === 'ADMIN') router.push('/admin');
      else router.push(redirectTo || '/dashboard');
    } catch {
      setError('Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      kicker="Welcome back"
      title={<>Pick up right<br />where you left off.</>}
      sub="Your tests, scores and resume checks are saved. Log in to see new invites, finish a practice paper or review your candidates."
    >
      <form className="form" onSubmit={login} noValidate>
        <h2>Welcome back</h2>
        <p className="lead">New to Revogen? <Link href="/register">Create an account</Link></p>

        {justRegistered && !error && (
          <div className="alert ok" role="status">
            <AuthIcon name="ok" />
            <span>Account created. Confirm your email from the link we sent, then log in here.</span>
          </div>
        )}
        {error && (
          <div className="alert" role="alert">
            <AuthIcon name="alert" />
            <span>{error}</span>
          </div>
        )}

        <div className="fields">
          <div className="field">
            <label htmlFor="l-email" className="sr">Email</label>
            <div className="ctl">
              <input id="l-email" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" autoFocus />
            </div>
          </div>
          <div className="field">
            <label htmlFor="l-pass" className="sr">Password</label>
            <div className="ctl">
              <input id="l-pass" className="pad-r" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
              <button type="button" className="eye" onClick={() => setShowPassword(s => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                <AuthIcon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
              </button>
            </div>
          </div>
          <div className="row-end"><Link href="/forgot-password" className="text-link">Forgot password?</Link></div>
          <button type="submit" className="submit" disabled={loading}>
            {loading ? <><span className="spin" />Logging in…</> : 'Log in'}
          </button>
        </div>

        <div className="divider">Or continue with</div>
        <GoogleSoon />

        <div className="divider">New to Revogen? Join as</div>
        <div className="roles">
          <Link href="/register/candidate" className="alt"><AuthIcon name="cap" size={18} />Candidate</Link>
          <Link href="/register/recruiter" className="alt"><AuthIcon name="briefcase" size={18} />Recruiter</Link>
        </div>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
