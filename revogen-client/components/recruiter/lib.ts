// Recruiter area: small shared helpers.
export { api, errorMessages, fmtDate, initials, qs, SaError, timeAgo } from '@/components/super-admin/api';

export const pct = (v: number | string | null | undefined, digits = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? `${n.toFixed(digits)}%` : '–';
};

export const scoreTone = (p: number) => (p >= 75 ? 'var(--green)' : p >= 50 ? 'var(--amber)' : 'var(--rose)');
export const scoreChip = (p: number) => (p >= 75 ? 'green' : p >= 50 ? 'amber' : 'rose');

export const fmtDateTime = (d: string | Date) =>
  new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const fmtDuration = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '–';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m ${String(s).padStart(2, '0')}s`;
};

export const SECURITY_META: Record<string, { label: string; hint: string; chip: string }> = {
  BASIC: { label: 'Basic', hint: 'Fullscreen, tab and copy/paste monitoring', chip: 'sky' },
  PRO: { label: 'Pro', hint: 'Basic plus camera, microphone, screen share and face checks', chip: 'dark' },
};

export const statusChip = (s?: string | null) => {
  const v = (s ?? '').toUpperCase();
  if (v === 'COMPLETED' || v === 'SUBMITTED') return { chip: 'green', label: 'Completed' };
  if (v === 'IN_PROGRESS' || v === 'STARTED') return { chip: 'indigo', label: 'In progress' };
  if (v === 'EXPIRED') return { chip: 'rose', label: 'Expired' };
  if (v === 'ACCEPTED') return { chip: 'sky', label: 'Accepted' };
  return { chip: 'amber', label: 'Pending' };
};
