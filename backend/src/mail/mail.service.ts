import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';
import { renderMail, type MailTemplate, type MailTemplateParams } from './templates/index.js';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const SEND_TIMEOUT_MS = 10_000;

export interface SendMailInput {
  to: string;
  template: MailTemplate;
  locale: string;
  params: MailTemplateParams;
  /**
   * Wird als Resend-`Idempotency-Key` mitgeschickt (max. 256 Zeichen, 24h
   * Lebensdauer). Die UserToken-id ist dafuer ein natuerlicher Wert: ein
   * Wiederholungsversuch derselben Anforderung erzeugt keine zweite Mail.
   */
  idempotencyKey: string;
}

type Transport = 'resend' | 'smtp' | 'log';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  private readonly transport: Transport;
  private readonly from: string;
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private smtp?: Transporter;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('RESEND_API_KEY') || undefined;
    const smtpHost = this.configService.get<string>('SMTP_HOST') || undefined;

    // Ein Backend, das Links auf "undefined/set-password" verschickt, ist
    // schlimmer als eines, das nicht startet.
    this.baseUrl = this.configService.getOrThrow<string>('APP_BASE_URL');
    this.from = this.configService.get<string>('MAIL_FROM') ?? 'Kasa Defteri <noreply@localhost>';

    // Reihenfolge ist Absicht: ein gesetzter API-Key gewinnt immer, damit man
    // in Produktion nicht versehentlich auf einem Dev-SMTP landet.
    if (this.apiKey) {
      this.transport = 'resend';
    } else if (smtpHost) {
      this.transport = 'smtp';
      this.smtp = nodemailer.createTransport({
        host: smtpHost,
        port: Number(this.configService.get<string>('SMTP_PORT') ?? 1025),
        secure: this.configService.get<string>('SMTP_SECURE') === 'true',
        // Mailpit kennt keine Auth. `auth` muss ganz entfallen — leere
        // Zugangsdaten { user: '', pass: '' } lassen die Verbindung scheitern.
        auth: this.smtpUser() ? { user: this.smtpUser()!, pass: this.configService.get<string>('SMTP_PASSWORD') ?? '' } : undefined,
      });
    } else {
      this.transport = 'log';
    }

    // Ohne diese Zeile raetselt man spaeter, warum keine Mail ankommt.
    this.logger.log(`Mail-Transport: ${this.transport} (Links auf ${this.baseUrl})`);
  }

  private smtpUser(): string | undefined {
    return this.configService.get<string>('SMTP_USER') || undefined;
  }

  async send(input: SendMailInput): Promise<void> {
    const { subject, html, text } = renderMail(input.template, input.locale, input.params, this.baseUrl);

    switch (this.transport) {
      case 'resend':
        await this.sendViaResend(input, subject, html, text);
        break;
      case 'smtp':
        await this.smtp!.sendMail({ from: this.from, to: input.to, subject, html, text });
        break;
      case 'log':
        // Nur hier darf der Link (und damit der Rohtoken) im Log stehen — das
        // ist der Sinn dieses Transports.
        this.logger.warn(
          `[Mail nicht verschickt: kein RESEND_API_KEY und kein SMTP_HOST]\n` +
            `An: ${input.to}\nBetreff: ${subject}\n${text}`,
        );
        break;
    }
  }

  private async sendViaResend(input: SendMailInput, subject: string, html: string, text: string): Promise<void> {
    const res = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': input.idempotencyKey,
      },
      body: JSON.stringify({ from: this.from, to: [input.to], subject, html, text }),
      // Ohne Timeout haengt ein langsamer Resend-Request am Request-Handler.
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Resend antwortete mit ${res.status}: ${body.slice(0, 500)}`);
    }
  }
}
