import { renderHtml, renderText } from './layout.js';

/** Sprachen, in denen Mails verschickt werden — deckungsgleich mit dem Frontend-i18n. */
export const MAIL_LOCALES = ['de', 'tr'] as const;
export type MailLocale = (typeof MAIL_LOCALES)[number];

export const MAIL_TEMPLATES = ['password-reset', 'invitation'] as const;
export type MailTemplate = (typeof MAIL_TEMPLATES)[number];

export interface MailTemplateParams {
  firstName: string;
  /** Rohtoken — landet ausschliesslich in der Link-URL, nie in einem Log. */
  token: string;
  expiresAt: Date;
}

export interface RenderedMail {
  subject: string;
  html: string;
  text: string;
}

interface Copy {
  subject: string;
  heading: (firstName: string) => string;
  intro: string;
  button: string;
  validity: (hours: number) => string;
  ignore: string;
}

const COPY: Record<MailTemplate, Record<MailLocale, Copy>> = {
  'password-reset': {
    de: {
      subject: 'Passwort zurücksetzen',
      heading: (firstName) => `Hallo ${firstName},`,
      intro: 'für Ihr Konto wurde ein neues Passwort angefordert. Über den folgenden Link können Sie eines festlegen.',
      button: 'Neues Passwort festlegen',
      validity: (hours) => `Der Link ist ${hours} Stunden gültig und kann nur einmal verwendet werden.`,
      ignore: 'Haben Sie das nicht angefordert, können Sie diese E-Mail ignorieren. Ihr bisheriges Passwort bleibt dann unverändert.',
    },
    tr: {
      subject: 'Şifre sıfırlama',
      heading: (firstName) => `Merhaba ${firstName},`,
      intro: 'hesabınız için yeni bir şifre talep edildi. Aşağıdaki bağlantıyla yeni bir şifre belirleyebilirsiniz.',
      button: 'Yeni şifre belirle',
      validity: (hours) => `Bağlantı ${hours} saat geçerlidir ve yalnızca bir kez kullanılabilir.`,
      ignore: 'Bu talebi siz yapmadıysanız bu e-postayı yok sayabilirsiniz. Mevcut şifreniz değişmeden kalır.',
    },
  },
  invitation: {
    de: {
      subject: 'Ihr Zugang zur Finanzverwaltung',
      heading: (firstName) => `Willkommen, ${firstName}!`,
      intro: 'für Sie wurde ein Zugang zur Finanzverwaltung der Frauenabteilung angelegt. Legen Sie über den folgenden Link ein Passwort fest, um Ihr Konto zu aktivieren.',
      button: 'Passwort festlegen',
      validity: (hours) => `Der Link ist ${hours} Stunden gültig und kann nur einmal verwendet werden.`,
      ignore: 'Ist der Link abgelaufen, wenden Sie sich bitte an die Person, die Ihnen den Zugang eingerichtet hat.',
    },
    tr: {
      subject: 'Mali yönetim erişiminiz',
      heading: (firstName) => `Hoş geldiniz, ${firstName}!`,
      intro: 'Kadınlar Kolu mali yönetimi için size bir hesap oluşturuldu. Hesabınızı etkinleştirmek için aşağıdaki bağlantıyla bir şifre belirleyin.',
      button: 'Şifre belirle',
      validity: (hours) => `Bağlantı ${hours} saat geçerlidir ve yalnızca bir kez kullanılabilir.`,
      ignore: 'Bağlantının süresi dolduysa lütfen hesabınızı oluşturan kişiye başvurun.',
    },
  },
};

function buildUrl(baseUrl: string, token: string): string {
  // Der Token steht im Query-String, nicht im Pfad: so landet er nicht in den
  // Access-Logs von nginx und Caddy, die nur den Pfad protokollieren.
  return `${baseUrl.replace(/\/+$/, '')}/set-password?token=${encodeURIComponent(token)}`;
}

export function renderMail(
  template: MailTemplate,
  locale: string,
  params: MailTemplateParams,
  baseUrl: string,
): RenderedMail {
  // Unbekannte Sprache faellt auf Deutsch zurueck — ein kaputter locale-Wert
  // darf keinen Versand scheitern lassen.
  const key: MailLocale = (MAIL_LOCALES as readonly string[]).includes(locale) ? (locale as MailLocale) : 'de';
  const copy = COPY[template][key];

  const hours = Math.max(1, Math.round((params.expiresAt.getTime() - Date.now()) / 3_600_000));
  const input = {
    heading: copy.heading(params.firstName),
    paragraphs: [copy.intro],
    buttonLabel: copy.button,
    buttonUrl: buildUrl(baseUrl, params.token),
    footnotes: [copy.validity(hours), copy.ignore],
  };

  return { subject: copy.subject, html: renderHtml(input), text: renderText(input) };
}
