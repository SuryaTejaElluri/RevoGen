import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { clientUrl, Email, invitationEmail, InviteInput, resetPasswordEmail, verificationEmail } from './templates';

/** Sends Revogen's transactional email through Brevo. */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  private async send(to: string, email: Email) {
    try {
      return await this.post(to, email);
    } catch (err: any) {
      // Surface Brevo's own reason (e.g. "unrecognised IP address", invalid key, unverified sender).
      const reason = err?.response?.data?.message || err?.message || 'unknown error';
      this.logger.error(`Brevo rejected email to ${to} (HTTP ${err?.response?.status ?? '-'}): ${reason}`);
      throw new Error(`Brevo: ${reason}`);
    }
  }

  private async post(to: string, email: Email) {
    const res = await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: {
          name: process.env.MAIL_FROM_NAME || 'Revogen',
          email: process.env.MAIL_FROM_EMAIL || 'surya07e@gmail.com',
        },
        to: [{ email: to }],
        subject: email.subject,
        htmlContent: email.html,
        textContent: email.text, // plain-text part: better deliverability and accessibility
      },
      {
        headers: { accept: 'application/json', 'content-type': 'application/json', 'api-key': process.env.BREVO_API_KEY },
        timeout: 15000,
      },
    );
    this.logger.log(`Email sent to ${to}: ${email.subject}`);
    return res.data;
  }

  /** Assessment invitation (MCQ or coding, Basic or Pro). */
  async sendTestInvitation(to: string, invite: Omit<InviteInput, 'url'> & { url?: string }) {
    return this.send(to, invitationEmail({ ...invite, url: invite.url ?? clientUrl('/assigned-tests') }));
  }

  /** Kept for existing callers (coding invites). */
  async sendCodingTestInvitation(
    email: string,
    candidateName: string | null,
    testTitle: string,
    securityLevel: string,
    duration: number,
    invitationUrl: string,
    extra: { questionCount?: number; invitedBy?: string | null } = {},
  ) {
    return this.sendTestInvitation(email, {
      kind: 'CODING', candidateName, testTitle, securityLevel, duration, url: invitationUrl, ...extra,
    });
  }

  async sendVerificationEmail(email: string, name: string, verificationUrl: string) {
    return this.send(email, verificationEmail(name, verificationUrl));
  }

  async sendResetPasswordEmail(email: string, name: string, resetUrl: string) {
    return this.send(email, resetPasswordEmail(name, resetUrl));
  }

  /** Super-admin check that email works; sends a sample invitation. */
  async sendTestEmail(email: string) {
    return this.send(email, invitationEmail({
      kind: 'MCQ', candidateName: 'there', testTitle: 'Sample: Backend developer screening', securityLevel: 'BASIC',
      duration: 30, questionCount: 30, invitedBy: 'Revogen', url: clientUrl('/assigned-tests'),
    }));
  }
}
