/** Ergebnis von shareLink: geteilt, kopiert, abgebrochen oder nicht möglich. */
export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Was geteilt wird (#354). */
export interface ShareData {
  title: string;
  text?: string;
  url: string;
}

/**
 * Handy oder Tablet? Dort gibt es das System-Teilen-Menü (WhatsApp, Signal, …).
 * Am PC öffnet navigator.share zwar teils auch ein Menü, ein kopierter Link ist dort aber praktischer.
 */
export function prefersSystemShare(nav: Navigator = navigator, win: Window = window): boolean {
  return typeof nav.share === 'function'
    && typeof win.matchMedia === 'function'
    && win.matchMedia('(pointer: coarse)').matches;
}

/**
 * Teilt einen Link (#354): am Handy über das System-Menü, sonst wird er in die
 * Zwischenablage kopiert. Bricht man das Menü ab, ist das kein Fehler.
 */
export async function shareLink(data: ShareData, nav: Navigator = navigator, win: Window = window): Promise<ShareResult> {
  if (prefersSystemShare(nav, win)) {
    try {
      await nav.share({ title: data.title, text: data.text, url: data.url });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Teilen ging nicht (z. B. nicht erlaubt) – dann wenigstens kopieren
    }
  }
  return (await copyText(data.url, nav)) ? 'copied' : 'failed';
}

/** Text in die Zwischenablage; ohne Clipboard-API (alte Browser, kein HTTPS) über ein Textfeld. */
export async function copyText(text: string, nav: Navigator = navigator): Promise<boolean> {
  try {
    if (nav.clipboard?.writeText) {
      await nav.clipboard.writeText(text);
      return true;
    }
  } catch {
    // weiter mit dem Ersatzweg
  }
  try {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    return ok;
  } catch {
    return false;
  }
}
