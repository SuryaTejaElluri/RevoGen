/**
 * Revogen email templates. One layout for every email: table-based with inline
 * styles (what email clients actually support), a hidden preheader, a plain-text
 * version, and every user-supplied value HTML-escaped.
 */

export interface Email {
  subject: string;
  html: string;
  text: string;
}

const BRAND = 'Revogen';
const C = {
  page: '#F3F4F6',
  card: '#FFFFFF',
  ink: '#111827',
  ink2: '#374151',
  muted: '#6B7280',
  line: '#E5E7EB',
  soft: '#F9FAFB',
  dark: '#111827',
  lime: '#A3E635',
  limeInk: '#1A2E05',
  indigo: '#4F46E5',
  indigoBg: '#EEF2FF',
  amberBg: '#FFFBEB',
  amberInk: '#78350F',
};
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/** Escape anything that came from a user (names, test titles, emails). */
export const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const clientUrl = (path = '') =>
  `${(process.env.CLIENT_URL || 'https://revo-gen.vercel.app').replace(/\/+$/, '')}${path}`;

const button = (label: string, url: string) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px">
  <tr><td style="border-radius:10px;background:${C.dark}">
    <a href="${esc(url)}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:10px">${esc(label)} &rarr;</a>
  </td></tr>
</table>`;

const fallbackLink = (url: string) => `
<p style="margin:16px 0 0;font-size:12.5px;line-height:1.6;color:${C.muted}">
  Button not working? Copy and paste this link into your browser:<br>
  <a href="${esc(url)}" style="color:${C.indigo};word-break:break-all">${esc(url)}</a>
</p>`;

/** Rows of label → value in a soft card. */
const details = (rows: [string, string][]) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0;background:${C.soft};border:1px solid ${C.line};border-radius:12px">
  ${rows.map(([k, v], i) => `
  <tr>
    <td style="padding:12px 18px;${i ? `border-top:1px solid ${C.line};` : ''}font-family:${FONT};font-size:13px;color:${C.muted};width:38%">${esc(k)}</td>
    <td style="padding:12px 18px;${i ? `border-top:1px solid ${C.line};` : ''}font-family:${FONT};font-size:14px;color:${C.ink};font-weight:600">${v}</td>
  </tr>`).join('')}
</table>`;

const checklist = (title: string, items: string[]) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0;background:${C.amberBg};border-radius:12px">
  <tr><td style="padding:16px 18px;font-family:${FONT}">
    <p style="margin:0 0 8px;font-size:13.5px;font-weight:700;color:${C.amberInk}">${esc(title)}</p>
    ${items.map((t) => `<p style="margin:4px 0;font-size:13.5px;line-height:1.55;color:${C.amberInk}">&#10003;&nbsp; ${esc(t)}</p>`).join('')}
  </td></tr>
</table>`;

/** The shared frame: preheader, brand bar, white card, footer. */
function layout(opts: { preheader: string; eyebrow?: string; heading: string; body: string; footerNote: string }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${esc(opts.heading)}</title>
</head>
<body style="margin:0;padding:0;background:${C.page};-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(opts.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page}">
  <tr><td align="center" style="padding:32px 16px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
      <tr><td style="padding:0 4px 16px">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td style="width:32px;height:32px;background:${C.lime};border-radius:9px;text-align:center;vertical-align:middle;font-family:${FONT};font-size:16px;font-weight:800;color:${C.limeInk}">R</td>
          <td style="padding-left:10px;font-family:${FONT};font-size:17px;font-weight:700;color:${C.ink};letter-spacing:-0.01em">${BRAND}</td>
        </tr></table>
      </td></tr>
      <tr><td style="background:${C.card};border:1px solid ${C.line};border-radius:16px;padding:36px 36px 32px">
        ${opts.eyebrow ? `<p style="margin:0 0 10px;font-family:${FONT};font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${C.indigo}">${esc(opts.eyebrow)}</p>` : ''}
        <h1 style="margin:0;font-family:${FONT};font-size:24px;line-height:1.3;font-weight:700;color:${C.ink};letter-spacing:-0.02em">${esc(opts.heading)}</h1>
        <div style="font-family:${FONT};font-size:15px;line-height:1.65;color:${C.ink2}">${opts.body}</div>
      </td></tr>
      <tr><td style="padding:20px 8px 0;font-family:${FONT};font-size:12px;line-height:1.6;color:${C.muted};text-align:center">
        ${esc(opts.footerNote)}<br>
        ${BRAND} &middot; Technical hiring, on evidence &middot; <a href="${esc(clientUrl())}" style="color:${C.muted}">${esc(clientUrl().replace(/^https?:\/\//, ''))}</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

const p = (html: string) => `<p style="margin:16px 0 0">${html}</p>`;

// ─── Test invitation (MCQ and coding, Basic and Pro) ─────────────────────────

export interface InviteInput {
  kind: 'MCQ' | 'CODING';
  candidateName?: string | null;
  testTitle: string;
  securityLevel: string; // BASIC | PRO
  duration: number; // minutes
  questionCount?: number;
  invitedBy?: string | null; // recruiter's name or email
  url: string;
}

const BASIC_PREP = [
  'Use a laptop or desktop with Chrome or Edge, and a stable internet connection.',
  'The test runs in fullscreen. Leaving fullscreen or switching tabs is recorded.',
  'Copy, paste and right-click are disabled during the test.',
  'Once you start, the timer keeps running, so set aside the full time.',
];
const PRO_PREP = [
  'Use a laptop or desktop with Chrome or Edge, and a stable internet connection.',
  'Your camera and microphone must stay on, and you will share your entire screen.',
  'Sit alone in a quiet, well-lit room with your face clearly visible.',
  'The test runs in fullscreen. Leaving it, switching tabs or a second person on camera is recorded.',
  'Once you start, the timer keeps running, so set aside the full time.',
];

export function invitationEmail(i: InviteInput): Email {
  const pro = String(i.securityLevel).toUpperCase() === 'PRO';
  const kindLabel = i.kind === 'MCQ' ? 'MCQ assessment' : 'coding assessment';
  const name = i.candidateName?.trim();
  const greeting = name ? `Hi ${esc(name)},` : 'Hi there,';
  const who = i.invitedBy?.trim() ? `<b>${esc(i.invitedBy.trim())}</b> has invited you` : 'You have been invited';
  const count = i.questionCount
    ? `${i.questionCount} ${i.kind === 'MCQ' ? 'multiple-choice question' : 'coding problem'}${i.questionCount === 1 ? '' : 's'}`
    : i.kind === 'MCQ' ? 'Multiple-choice questions' : 'Coding problems';
  const rows: [string, string][] = [
    ['Assessment', esc(i.testTitle)],
    ['Format', esc(count)],
    ['Time limit', `${esc(i.duration)} minutes`],
    ['Proctoring', pro ? 'Pro &middot; camera, microphone and screen' : 'Basic &middot; fullscreen and browser activity'],
  ];
  if (i.kind === 'CODING') rows.splice(2, 0, ['Languages', 'Python, JavaScript, Java, C++ or C']);

  const body = [
    p(greeting),
    p(`${who} to take a <b>${kindLabel}</b> on ${BRAND}. It's the next step in the hiring process, and it takes about ${esc(i.duration)} minutes.`),
    details(rows),
    checklist(pro ? 'Before you start (Pro proctoring)' : 'Before you start', pro ? PRO_PREP : BASIC_PREP),
    button('Open your assessment', i.url),
    p(`<span style="font-size:13.5px;color:${C.muted}">Sign in (or create a free account) with <b>this email address</b>, then open <b>Assigned tests</b>. You can take the test once.</span>`),
    fallbackLink(i.url),
    p('Good luck!<br>The ' + BRAND + ' team'),
  ].join('');

  const subject = `${i.invitedBy?.trim() ? `${i.invitedBy.trim()} invited you` : "You're invited"}: ${i.testTitle} (${i.kind === 'MCQ' ? 'MCQ' : 'coding'} assessment)`;
  const text = [
    name ? `Hi ${name},` : 'Hi there,',
    '',
    `${i.invitedBy?.trim() ? `${i.invitedBy.trim()} has invited you` : 'You have been invited'} to take a ${kindLabel} on ${BRAND}.`,
    '',
    `Assessment: ${i.testTitle}`,
    `Format: ${count}`,
    ...(i.kind === 'CODING' ? ['Languages: Python, JavaScript, Java, C++ or C'] : []),
    `Time limit: ${i.duration} minutes`,
    `Proctoring: ${pro ? 'Pro (camera, microphone and screen)' : 'Basic (fullscreen and browser activity)'}`,
    '',
    pro ? 'Before you start (Pro proctoring):' : 'Before you start:',
    ...(pro ? PRO_PREP : BASIC_PREP).map((t) => `- ${t}`),
    '',
    `Open your assessment: ${i.url}`,
    'Sign in (or create a free account) with this email address, then open Assigned tests. You can take the test once.',
    '',
    `Good luck!`,
    `The ${BRAND} team`,
  ].join('\n');

  return {
    subject,
    text,
    html: layout({
      preheader: `${i.testTitle} · ${i.duration} min ${i.kind === 'MCQ' ? 'MCQ' : 'coding'} assessment · ${pro ? 'Pro' : 'Basic'} proctoring`,
      eyebrow: i.kind === 'MCQ' ? 'MCQ assessment invitation' : 'Coding assessment invitation',
      heading: `You're invited to ${i.testTitle}`,
      body,
      footerNote: "You're receiving this because a recruiter invited this email address to an assessment on Revogen. If it wasn't meant for you, you can ignore it.",
    }),
  };
}

// ─── Account emails ──────────────────────────────────────────────────────────

export function verificationEmail(name: string, url: string): Email {
  const body = [
    p(`Hi ${esc(name || 'there')},`),
    p(`Thanks for signing up for ${BRAND}. Confirm your email address to activate your account.`),
    button('Verify email address', url),
    p(`<span style="font-size:13.5px;color:${C.muted}">This link expires in 24 hours.</span>`),
    fallbackLink(url),
  ].join('');
  return {
    subject: `Verify your ${BRAND} account`,
    text: `Hi ${name || 'there'},\n\nThanks for signing up for ${BRAND}. Confirm your email address to activate your account:\n${url}\n\nThis link expires in 24 hours.\n\nThe ${BRAND} team`,
    html: layout({
      preheader: 'Confirm your email address to activate your account.',
      eyebrow: 'Welcome',
      heading: 'Confirm your email address',
      body,
      footerNote: "If you didn't create a Revogen account, you can ignore this email.",
    }),
  };
}

export function resetPasswordEmail(name: string, url: string): Email {
  const body = [
    p(`Hi ${esc(name || 'there')},`),
    p(`We received a request to reset the password for your ${BRAND} account. Choose a new password with the button below.`),
    button('Reset password', url),
    p(`<span style="font-size:13.5px;color:${C.muted}">This link expires in 30 minutes and can be used once. If you didn't ask for this, you can ignore this email; your password won't change.</span>`),
    fallbackLink(url),
  ].join('');
  return {
    subject: `Reset your ${BRAND} password`,
    text: `Hi ${name || 'there'},\n\nWe received a request to reset the password for your ${BRAND} account. Choose a new password here:\n${url}\n\nThis link expires in 30 minutes. If you didn't ask for this, ignore this email.\n\nThe ${BRAND} team`,
    html: layout({
      preheader: 'Use this link within 30 minutes to choose a new password.',
      eyebrow: 'Account security',
      heading: 'Reset your password',
      body,
      footerNote: 'For your security, never share this email or link with anyone.',
    }),
  };
}
