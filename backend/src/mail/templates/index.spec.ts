import { renderMail, type MailJob } from './index.js';

const BASE = 'http://localhost:5173';

const resetParams = { firstName: 'Ayşe', token: 'abc-123_XYZ', expiresAt: new Date(Date.now() + 2 * 3_600_000) };
const resetJob: MailJob = { template: 'password-reset', params: resetParams };

const approvedJob: MailJob = {
  template: 'account-approved',
  params: { firstName: 'Ayşe' },
};

describe('renderMail', () => {
  it('liefert Betreff, HTML und Plaintext fuer beide Sprachen und beide Mails', () => {
    for (const locale of ['de', 'tr'] as const) {
      for (const job of [resetJob, approvedJob]) {
        const mail = renderMail(job, locale, BASE);
        expect(mail.subject.length).toBeGreaterThan(0);
        expect(mail.html.length).toBeGreaterThan(0);
        // Plaintext ist Pflicht, nicht optional: reine HTML-Mails werden von
        // Spamfiltern schlechter bewertet.
        expect(mail.text.length).toBeGreaterThan(0);
      }
    }
  });

  it('unterscheidet Deutsch und Tuerkisch', () => {
    expect(renderMail(resetJob, 'de', BASE).subject).not.toBe(renderMail(resetJob, 'tr', BASE).subject);
    expect(renderMail(approvedJob, 'de', BASE).subject).not.toBe(renderMail(approvedJob, 'tr', BASE).subject);
  });

  it('unterscheidet die beiden Mailarten', () => {
    expect(renderMail(resetJob, 'de', BASE).subject).not.toBe(renderMail(approvedJob, 'de', BASE).subject);
  });

  it('faellt bei unbekannter Sprache auf Deutsch zurueck', () => {
    expect(renderMail(resetJob, 'klingon', BASE).subject).toBe(renderMail(resetJob, 'de', BASE).subject);
    expect(renderMail(approvedJob, 'klingon', BASE).subject).toBe(renderMail(approvedJob, 'de', BASE).subject);
  });

  it('baut den Reset-Link auf /set-password mit URL-kodiertem Token', () => {
    const mail = renderMail({ template: 'password-reset', params: { ...resetParams, token: 'a+b/c=' } }, 'de', BASE);
    expect(mail.text).toContain(`${BASE}/set-password?token=a%2Bb%2Fc%3D`);
  });

  it('verlinkt bei der Freischaltung die Anmeldung und traegt keinen Token', () => {
    const mail = renderMail(approvedJob, 'de', BASE);
    expect(mail.text).toContain(`${BASE}/login`);
    expect(mail.text).not.toContain('token=');
    expect(mail.text).not.toContain('set-password');
  });

  it('haengt keinen doppelten Schraegstrich an, wenn die Basis-URL einen hat', () => {
    for (const job of [resetJob, approvedJob]) {
      const mail = renderMail(job, 'de', 'http://localhost:5173/');
      expect(mail.text).not.toContain('5173//');
    }
  });

  it('maskiert den Vornamen im HTML — in beiden Mailarten', () => {
    // firstName ist frei editierbar und der einzige nutzerkontrollierte
    // String, der ins Mail-HTML wandert.
    const evil = '<script>x</script>';
    for (const mail of [
      renderMail({ template: 'password-reset', params: { ...resetParams, firstName: evil } }, 'de', BASE),
      renderMail({ template: 'account-approved', params: { firstName: evil } }, 'de', BASE),
    ]) {
      expect(mail.html).not.toContain('<script>');
      expect(mail.html).toContain('&lt;script&gt;');
    }
  });

  it('nennt die Laufzeit des Reset-Links in Stunden', () => {
    expect(renderMail(resetJob, 'de', BASE).text).toContain('2 Stunden');
  });
});
