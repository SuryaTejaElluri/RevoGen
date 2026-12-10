// Invitation emails: professional template, Basic vs Pro instructions, escaping,
// and that MCQ invites now email every candidate. No real email is sent.
import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { invitationEmail, resetPasswordEmail, verificationEmail } from './templates';
import { MailController } from './mail.controller';
import { SuperAdminGuard } from '../auth/super-admin.guard';
import { TestsService } from '../tests/tests.service';

const base = { candidateName: 'Priya', testTitle: 'Backend screening', duration: 30, questionCount: 30, invitedBy: 'Acme Hiring', url: 'https://revo-gen.vercel.app/assigned-tests' };

describe('invitation email template', () => {
  it('has a clear subject, the test details and a button to the assessment', () => {
    const e = invitationEmail({ ...base, kind: 'MCQ', securityLevel: 'BASIC' });
    expect(e.subject).toBe('Acme Hiring invited you: Backend screening (MCQ assessment)');
    expect(e.html).toContain('Backend screening');
    expect(e.html).toContain('30 multiple-choice questions');
    expect(e.html).toContain('30 minutes');
    expect(e.html).toContain('href="https://revo-gen.vercel.app/assigned-tests"');
    expect(e.html).toContain('Open your assessment');
    expect(e.text).toContain('Open your assessment: https://revo-gen.vercel.app/assigned-tests');
  });

  it('gives Basic and Pro candidates different instructions', () => {
    const basic = invitationEmail({ ...base, kind: 'CODING', securityLevel: 'BASIC' });
    const pro = invitationEmail({ ...base, kind: 'CODING', securityLevel: 'PRO' });
    expect(basic.html).toContain('Basic &middot; fullscreen and browser activity');
    expect(basic.html).not.toMatch(/camera/i);
    expect(pro.html).toContain('Before you start (Pro proctoring)');
    expect(pro.html).toMatch(/camera and microphone must stay on/i);
    expect(pro.text).toMatch(/share your entire screen/i);
    expect(basic.html).toContain('Python, JavaScript, Java, C++ or C');
  });

  it('escapes names and titles so they cannot inject HTML', () => {
    const e = invitationEmail({ ...base, kind: 'MCQ', securityLevel: 'BASIC', testTitle: '<script>alert(1)</script> & "Co"', candidateName: '<b>x</b>' });
    expect(e.html).not.toContain('<script>');
    expect(e.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;Co&quot;');
    expect(e.html).not.toContain('<b>x</b>');
  });

  it('works without a name or recruiter', () => {
    const e = invitationEmail({ ...base, kind: 'MCQ', securityLevel: 'BASIC', candidateName: null, invitedBy: null });
    expect(e.subject).toBe("You're invited: Backend screening (MCQ assessment)");
    expect(e.html).toContain('Hi there,');
  });

  it('account emails use the same layout with the right expiry', () => {
    expect(verificationEmail('Priya', 'https://x/v').text).toContain('24 hours');
    expect(resetPasswordEmail('Priya', 'https://x/r').text).toContain('30 minutes');
    expect(verificationEmail('Priya', 'https://x/v').html).toContain('Revogen');
  });
});

describe('MCQ invitations send email', () => {
  function setup() {
    const invites: { email: string; testId: string }[] = [{ email: 'old@x.dev', testId: 'T' }];
    const prisma: any = {
      test: {
        findFirst: async () => ({ id: 'T', createdById: 'admin' }),
        findUnique: async () => ({ title: 'Backend screening', duration: 30, securityLevel: 'PRO' }),
      },
      testInvitation: {
        findMany: async ({ where }: any) => invites.filter((i) => where.email.in.includes(i.email)),
        createMany: async ({ data }: any) => { data.forEach((d: any) => { if (!invites.some((i) => i.email === d.email)) invites.push(d); }); return { count: data.length }; },
      },
      user: {
        findUnique: async () => ({ name: 'Acme Hiring', email: 'hr@acme.com' }),
        findMany: async () => [{ email: 'Old@x.dev', name: 'Old Candidate' }],
      },
      question: { count: async () => 25 },
    };
    const mail = { sendTestInvitation: jest.fn(async () => undefined) };
    return { invites, mail, service: new TestsService(prisma, mail as any) };
  }

  it('emails every invitee (new and re-invited) with the test details', async () => {
    const { service, mail, invites } = setup();
    const res = await service.inviteCandidates('T', ['new@x.dev', 'OLD@x.dev', 'bad-email'], 'admin');
    expect(res).toEqual(expect.objectContaining({ count: 2, newInvites: 1, alreadyInvited: 1, emailed: 2, emailFailed: [] }));
    expect(invites.map((i) => i.email).sort()).toEqual(['new@x.dev', 'old@x.dev']);
    expect(mail.sendTestInvitation).toHaveBeenCalledTimes(2);
    expect(mail.sendTestInvitation).toHaveBeenCalledWith('old@x.dev', expect.objectContaining({
      kind: 'MCQ', candidateName: 'Old Candidate', testTitle: 'Backend screening', securityLevel: 'PRO', duration: 30, questionCount: 25, invitedBy: 'Acme Hiring',
    }));
  });

  it('keeps invitations when an email fails, and reports which', async () => {
    const { service, mail } = setup();
    mail.sendTestInvitation.mockRejectedValueOnce(new Error('Brevo down') as never);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await service.inviteCandidates('T', ['a@x.dev', 'b@x.dev'], 'admin');
    expect(res.emailed).toBe(1);
    expect(res.emailFailed).toEqual(['a@x.dev']);
  });
});

describe('POST /mail/test', () => {
  it('is for super admins only', () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, MailController.prototype.sendTest) as unknown[];
    expect(guards).toContain(SuperAdminGuard);
  });
});
