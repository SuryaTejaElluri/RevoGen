import { BadRequestException, Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { SuperAdminGuard } from '../auth/super-admin.guard';
import { isValidEmail, normalizeEmail } from '../common/invitations';
import { MailService } from './mail.service';

@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  /** Sends a sample invitation. Super admins only, so the API can't be used to send spam. */
  @Post('test')
  @UseGuards(AuthGuard('jwt'), SuperAdminGuard)
  async sendTest(@Body() body: { email: string }) {
    const email = normalizeEmail(body?.email);
    if (!isValidEmail(email)) throw new BadRequestException('Enter a valid email address.');
    await this.mailService.sendTestEmail(email);
    return { success: true, message: `Sample email sent to ${email}.` };
  }
}
