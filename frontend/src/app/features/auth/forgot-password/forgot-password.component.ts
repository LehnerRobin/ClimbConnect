import { Component, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../services/auth.service';
import { PageBandComponent } from '../../../shared/page-band.component';
import { CarabinerSpinnerComponent } from '../../../shared/carabiner-spinner.component';

/** Einfache Prüfung auf das Format name@domain.tld */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * „Passwort vergessen“ (#436): Adresse eingeben, das Backend schickt einen Rücksetz-Link –
 * aber nur an ein Konto, das mit genau dieser Adresse registriert ist. Die Antwort ist immer
 * dieselbe, damit niemand herausfinden kann, welche Adressen registriert sind.
 */
@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [RouterLink, PageBandComponent, CarabinerSpinnerComponent],
  template: `
    <section class="auth-page">
      <app-page-band image="/assets/fels/kampermauer-wand.jpg" position="60% top" size="tall">
        <div class="auth-layout">
          <div class="auth-intro">
            <p class="cc-eyebrow">ClimbConnect</p>
            <h1 class="cc-h1">Passwort <em>vergessen?</em></h1>
            <p class="cc-lead">Kein Problem. Wir schicken dir einen Link, mit dem du ein neues Passwort setzen kannst.</p>
          </div>

          <div class="auth-card" aria-live="polite">
            @if (sent) {
              <h2 class="cc-h2 auth-title">Schau in dein Postfach</h2>
              <p>{{ sent }}</p>
              <p>Der Link gilt 1 Stunde. Keine Mail bekommen? Schau auch im Spam-Ordner nach oder fordere in 2 Minuten einen neuen an.</p>
              <p class="auth-switch"><a routerLink="/login">Zurück zur Anmeldung</a></p>
            } @else {
              <h2 class="cc-h2 auth-title">Neues Passwort anfordern</h2>
              <form class="auth-form" novalidate (submit)="submit(email.value); $event.preventDefault()">
                <div class="cc-field">
                  <label for="email">E-Mail-Adresse deines Kontos</label>
                  <input id="email" class="cc-input" #email type="email"
                         placeholder="deine.email@example.com" autocomplete="email">
                </div>

                @if (errorMessage) {
                  <div class="cc-msg cc-msg-error" role="alert">{{ errorMessage }}</div>
                }

                <button type="submit" class="cc-btn auth-button" [disabled]="sending">
                  @if (sending) { <app-carabiner-spinner label="Link wird geschickt" />Sendet … } @else { Link schicken }
                </button>
              </form>
              <p class="auth-switch">Doch wieder eingefallen? <a routerLink="/login">Zur Anmeldung</a></p>
            }
          </div>
        </div>
      </app-page-band>
    </section>
  `,
  styleUrl: '../auth.css'
})
export class ForgotPasswordComponent {
  private auth = inject(AuthService);

  sending = false;
  /** Neutrale Bestätigung vom Server – gesetzt, sobald der Antrag durch ist. */
  sent = '';
  errorMessage = '';

  /** Prüft die Adresse im Browser und fordert dann den Link an. */
  submit(email: string): void {
    if (this.sending) return;
    email = email.trim();
    this.errorMessage = '';
    if (!EMAIL_PATTERN.test(email)) {
      this.errorMessage = 'Bitte gib eine gültige E-Mail-Adresse ein (z. B. name@example.com).';
      return;
    }

    this.sending = true;
    this.auth.forgotPassword(email).subscribe({
      next: res => {
        this.sending = false;
        this.sent = res.message;
      },
      error: (err: HttpErrorResponse) => {
        this.sending = false;
        this.errorMessage = err.status === 429
          ? 'Zu viele Versuche. Bitte warte eine Minute.'
          : 'Das hat nicht geklappt. Bitte versuche es später noch einmal.';
      }
    });
  }
}
