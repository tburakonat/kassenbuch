import { escapeHtml } from './escape.js';

interface LayoutInput {
  heading: string;
  /** Absaetze vor dem Knopf. Werden maskiert, duerfen also freien Text tragen. */
  paragraphs: string[];
  buttonLabel: string;
  buttonUrl: string;
  /** Kleingedrucktes unter dem Knopf, z. B. Laufzeit und "ignorieren"-Hinweis. */
  footnotes: string[];
}

/**
 * Gemeinsame HTML-Huelle aller Mails. Bewusst Tabellen-frei und mit
 * Inline-Styles: Mail-Clients werfen <style>-Bloecke gerne weg, und ein
 * einspaltiges Layout braucht kein Tabellengeruest.
 *
 * Farben sind hier hart kodiert statt aus den CSS-Tokens des Frontends
 * uebernommen — Mail-Clients koennen keine CSS-Variablen und kein
 * prefers-color-scheme zuverlaessig aufloesen.
 */
export function renderHtml({ heading, paragraphs, buttonLabel, buttonUrl, footnotes }: LayoutInput): string {
  const safeUrl = escapeHtml(buttonUrl);

  return [
    '<!doctype html>',
    '<html lang="de"><body style="margin:0;padding:24px;background:#edeae0;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,sans-serif;">',
    '<div style="max-width:520px;margin:0 auto;background:#f5f2ea;border:1px solid #dad5c8;border-radius:16px;padding:28px;">',
    `<h1 style="margin:0 0 16px;font-size:20px;color:#2b3a39;">${escapeHtml(heading)}</h1>`,
    ...paragraphs.map((p) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.55;color:#2b3a39;">${escapeHtml(p)}</p>`),
    `<p style="margin:24px 0;"><a href="${safeUrl}" style="display:inline-block;background:#1f5c57;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:12px;">${escapeHtml(buttonLabel)}</a></p>`,
    // Der Link zusaetzlich als Text: manche Clients unterdruecken Knoepfe,
    // und mancher Nutzer kopiert die URL lieber selbst.
    `<p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#5b6a68;word-break:break-all;">${safeUrl}</p>`,
    ...footnotes.map((f) => `<p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#5b6a68;">${escapeHtml(f)}</p>`),
    '</div></body></html>',
  ].join('');
}

/**
 * Plaintext-Variante derselben Mail. Pflicht, nicht optional: reine
 * HTML-Mails werden von Spamfiltern schlechter bewertet, und
 * Plaintext-Clients saehen sonst nichts.
 */
export function renderText({ heading, paragraphs, buttonUrl, footnotes }: LayoutInput): string {
  return [heading, '', ...paragraphs, '', buttonUrl, '', ...footnotes].join('\n');
}
