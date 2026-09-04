import { renderHtml, renderText } from './layout.js';

/** Sprachen, in denen Mails verschickt werden — deckungsgleich mit dem Frontend-i18n. */
export const MAIL_LOCALES = ['de', 'tr'] as const;
export type MailLocale = (typeof MAIL_LOCALES)[number];

export interface RenderedMail {
  subject: string;
  html: string;
  text: string;
}

/**
 * Die Mails unterscheiden sich in ihren Parametern, nicht nur im Text: der
 * Reset-Link traegt einen Token und laeuft ab, die Freischaltungs-Mail zeigt
 * einfach auf die Anmeldung. Deshalb eine diskriminierte Union statt eines
 * gemeinsamen Parameter-Objekts — so kann kein Aufrufer eine Reset-Mail ohne
 * Token oder eine Freischaltungs-Mail mit Token bauen.
 */
export type MailJob =
  | { template: 'password-reset'; params: { firstName: string; token: string; expiresAt: Date } }
  | { template: 'account-approved'; params: { firstName: string } };

export type MailTemplate = MailJob['template'];

interface Copy {
  subject: string;
  heading: (firstName: string) => string;
  intro: string;
  button: string;
  /** Kleingedrucktes unter dem Knopf. */
  footnotes: string[];
}

const RESET_COPY: Record<MailLocale, Copy & { validity: (hours: number) => string }> = {
  de: {
    subject: 'Passwort zurücksetzen',
    heading: (firstName) => `Hallo ${firstName},`,
    intro: 'für Ihr Konto wurde ein neues Passwort angefordert. Über den folgenden Link können Sie eines festlegen.',
    button: 'Neues Passwort festlegen',
    validity: (hours) => `Der Link ist ${hours} Stunden gültig und kann nur einmal verwendet werden.`,
    footnotes: [
      'Haben Sie das nicht angefordert, können Sie diese E-Mail ignorieren. Ihr bisheriges Passwort bleibt dann unverändert.',
    ],
  },
  tr: {
    subject: 'Şifre sıfırlama',
    heading: (firstName) => `Merhaba ${firstName},`,
    intro: 'hesabınız için yeni bir şifre talep edildi. Aşağıdaki bağlantıyla yeni bir şifre belirleyebilirsiniz.',
    button: 'Yeni şifre belirle',
    validity: (hours) => `Bağlantı ${hours} saat geçerlidir ve yalnızca bir kez kullanılabilir.`,
    footnotes: ['Bu talebi siz yapmadıysanız bu e-postayı yok sayabilirsiniz. Mevcut şifreniz değişmeden kalır.'],
  },
};

const APPROVED_COPY: Record<MailLocale, Copy> = {
  de: {
    subject: 'Ihr Zugang ist freigeschaltet',
    heading: (firstName) => `Hallo ${firstName},`,
    intro:
      'Ihr Zugang zur Finanzverwaltung der Frauenabteilung wurde freigeschaltet. Sie können sich jetzt mit der E-Mail-Adresse und dem Passwort anmelden, die Sie bei der Registrierung angegeben haben.',
    button: 'Jetzt anmelden',
    footnotes: [
      'Zu Beginn haben Sie Leserechte: Sie sehen alle Einträge und können Berichte herunterladen. Weitere Rechte kann eine Administratorin vergeben.',
    ],
  },
  tr: {
    subject: 'Erişiminiz onaylandı',
    heading: (firstName) => `Merhaba ${firstName},`,
    intro:
      'Kadınlar Kolu mali yönetimine erişiminiz onaylandı. Artık kayıt olurken belirttiğiniz e-posta adresi ve şifreyle giriş yapabilirsiniz.',
    button: 'Şimdi giriş yap',
    footnotes: [
      'Başlangıçta görüntüleme yetkiniz var: tüm kayıtları görür ve raporları indirebilirsiniz. Ek yetkileri bir yönetici verebilir.',
    ],
  },
};

/** Unbekannte Sprache faellt auf Deutsch zurueck — ein kaputter locale-Wert
 *  darf keinen Versand scheitern lassen. */
function pickLocale(locale: string): MailLocale {
  return (MAIL_LOCALES as readonly string[]).includes(locale) ? (locale as MailLocale) : 'de';
}

function baseUrlWithoutSlash(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '');
}

export function renderMail(job: MailJob, locale: string, baseUrl: string): RenderedMail {
  const key = pickLocale(locale);

  if (job.template === 'account-approved') {
    const copy = APPROVED_COPY[key];
    const input = {
      heading: copy.heading(job.params.firstName),
      paragraphs: [copy.intro],
      buttonLabel: copy.button,
      buttonUrl: `${baseUrlWithoutSlash(baseUrl)}/login`,
      footnotes: copy.footnotes,
    };
    return { subject: copy.subject, html: renderHtml(input), text: renderText(input) };
  }

  const copy = RESET_COPY[key];
  const hours = Math.max(1, Math.round((job.params.expiresAt.getTime() - Date.now()) / 3_600_000));
  const input = {
    heading: copy.heading(job.params.firstName),
    paragraphs: [copy.intro],
    buttonLabel: copy.button,
    // Der Token steht im Query-String, nicht im Pfad: so landet er nicht in
    // den Access-Logs von nginx und Caddy, die nur den Pfad protokollieren.
    buttonUrl: `${baseUrlWithoutSlash(baseUrl)}/set-password?token=${encodeURIComponent(job.params.token)}`,
    footnotes: [copy.validity(hours), ...copy.footnotes],
  };
  return { subject: copy.subject, html: renderHtml(input), text: renderText(input) };
}
