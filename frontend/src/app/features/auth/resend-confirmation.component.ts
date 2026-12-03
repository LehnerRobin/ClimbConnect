import { Component, Input, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../services/auth.service';

/**
 * Knopf „Bestätigungs-Mail erneut senden“ (#243) – auf Registrierung, Login und Bestätigungsseite.
 */
@Component({
  selector: 'app-resend-confirmation',
  standalone: true,
  template: `
    <div class="resend">
      <button type="button" class="cc-btn-glass resend-btn" (click)="resend()" [disabled]="sending || !email">
        {{ sending ? 'Wird gesendet…' : 'Bestätigungs-Mail erneut senden' }}
      </button>
      @if (message) {
        <p class="resend-msg" [class.error]="failed" role="status">{{ message }}</p>
      }
    </div>
  `,
  styles: [`
    .resend { display: grid; gap: 8px; margin-top: 12px; }
    .resend-btn { justify-self: start; }
    .resend-msg { margin: 0; font-size: 14px; }
    .resend-msg.error { color: #A8431B; }
  `]
})
export class ResendConfirmationComponent {
  private auth = inject(AuthService);

  /** Adresse, an die die Mail gehen soll. */
  @Input() email = '';

  sending = false;
  message = '';
  failed = false;

  /** Fordert eine neue Mail an und zeigt das Ergebnis darunter an. */
  resend(): void {
    if (!this.email || this.sending) return;
    this.sending = true;
    this.message = '';
    this.auth.resendConfirmation(this.email).subscribe({
      next: () => {
        this.sending = false;
        this.failed = false;
        this.message = `Neue E-Mail an ${this.email} ist unterwegs – schau auch im Spam-Ordner nach.`;
      },
      error: (err: HttpErrorResponse) => {
        this.sending = false;
        this.failed = true;
        this.message = err.status === 429
          ? 'Zu viele Versuche. Bitte warte eine Minute.'
          : 'Das hat nicht geklappt. Bitte versuche es später noch einmal.';
      }
    });
  }
}
