import { Injectable, signal } from '@angular/core';

/**
 * Zeigt kurze Meldungen app-weit an (Toast unten am Bildschirm, siehe ToastComponent).
 * Wird vom errorInterceptor genutzt, wenn der Server nicht erreichbar ist oder einen Fehler meldet.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {

  /** Aktuell angezeigte Meldung oder null. */
  readonly message = signal<string | null>(null);

  /** Art der Meldung: Fehler (rot) oder Erfolg (grün, z. B. „Gebiet gespeichert.“ im Admin-Bereich, #462). */
  readonly kind = signal<'error' | 'success'>('error');

  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  /** Zeigt eine Fehlermeldung für einige Sekunden an. */
  showError(text: string): void {
    this.show(text, 'error', 6000);
  }

  /** Zeigt eine Erfolgsmeldung kurz an (#462). */
  showSuccess(text: string): void {
    this.show(text, 'success', 4000);
  }

  private show(text: string, kind: 'error' | 'success', ms: number): void {
    this.kind.set(kind);
    this.message.set(text);
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.message.set(null), ms);
  }

  /** Blendet die Meldung sofort aus (Schließen-Knopf). */
  dismiss(): void {
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.message.set(null);
  }
}
