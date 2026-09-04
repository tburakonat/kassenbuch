/**
 * Maskiert die fuenf HTML-kritischen Zeichen. Pflicht fuer jeden Wert, der
 * aus der Datenbank ins Mail-HTML wandert — `firstName` ist frei editierbar
 * und damit der einzige nutzerkontrollierte String in den Templates.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
