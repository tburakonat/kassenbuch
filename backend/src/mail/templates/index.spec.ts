import { renderMail } from './index.js';

const params = {
  firstName: 'Ayşe',
  token: 'abc-123_XYZ',
  expiresAt: new Date(Date.now() + 2 * 3_600_000),
};

const BASE = 'http://localhost:5173';

describe('renderMail', () => {
  it('liefert Betreff, HTML und Plaintext fuer beide Sprachen', () => {
    for (const locale of ['de', 'tr'] as const) {
      for (const template of ['password-reset', 'invitation'] as const) {
        const mail = renderMail(template, locale, params, BASE);
        expect(mail.subject.length).toBeGreaterThan(0);
        expect(mail.html.length).toBeGreaterThan(0);
        // Plaintext ist Pflicht, nicht optional: reine HTML-Mails werden von
        // Spamfiltern schlechter bewertet.
        expect(mail.text.length).toBeGreaterThan(0);
      }
    }
  });

  it('unterscheidet Deutsch und Tuerkisch', () => {
    const de = renderMail('password-reset', 'de', params, BASE);
    const tr = renderMail('password-reset', 'tr', params, BASE);
    expect(de.subject).not.toBe(tr.subject);
  });

  it('faellt bei unbekannter Sprache auf Deutsch zurueck', () => {
    const unknown = renderMail('password-reset', 'klingon', params, BASE);
    const de = renderMail('password-reset', 'de', params, BASE);
    expect(unknown.subject).toBe(de.subject);
  });

  it('baut den Link auf /set-password mit URL-kodiertem Token', () => {
    const mail = renderMail('password-reset', 'de', { ...params, token: 'a+b/c=' }, BASE);
    expect(mail.text).toContain(`${BASE}/set-password?token=a%2Bb%2Fc%3D`);
  });

  it('haengt keinen doppelten Schraegstrich an, wenn die Basis-URL einen hat', () => {
    const mail = renderMail('password-reset', 'de', params, 'http://localhost:5173/');
    expect(mail.text).toContain('http://localhost:5173/set-password?token=');
    expect(mail.text).not.toContain('5173//set-password');
  });

  it('maskiert den Vornamen im HTML', () => {
    // firstName ist frei editierbar und der einzige nutzerkontrollierte
    // String, der ins Mail-HTML wandert.
    const mail = renderMail('invitation', 'de', { ...params, firstName: '<script>x</script>' }, BASE);
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('&lt;script&gt;');
  });

  it('nennt die Laufzeit in Stunden', () => {
    const mail = renderMail('password-reset', 'de', params, BASE);
    expect(mail.text).toContain('2 Stunden');
  });
});
