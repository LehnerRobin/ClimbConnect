import { Component, OnInit, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../services/auth.service';
import { PageBandComponent } from '../../../shared/page-band.component';
import { CarabinerSpinnerComponent } from '../../../shared/carabiner-spinner.component';

/** Mindestlänge – gleich wie bei der Registrierung und im Backend. */
const MIN_LENGTH = 8;

/**
 * Ziel des Links aus der Rücksetz-Mail (#436): /passwort-neu?token=…
 * Neues Passwort zweimal eingeben; bei Erfolg ist man direkt angemeldet.
 */
@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [RouterLink, PageBandComponent, CarabinerSpinnerComponent],
  template: `
    <section class="auth-page">
      <app-page-band image="/assets/fels/kampermauer-wand.jpg" position="60% top" size="tall">
        <div class="auth-layout">
          <div class="auth-intro">
            <p class="cc-eyebrow">ClimbConnect</p>
            <h1 class="cc-h1">Neues <em>Passwort</em></h1>
          </div>

          <div class="auth-card" aria-live="polite">
            @switch (state) {
              @case ('form') {
                <h2 class="cc-h2 auth-title">Passwort setzen</h2>
                <form class="auth-form" novalidate
                      (submit)="submit(password.value, repeat.value); $event.preventDefault()">
                  <div class="cc-field">
                    <label for="password">Neues Passwort</label>
                    <input id="password" class="cc-input" #password type="password"
                           placeholder="Mindestens 8 Zeichen" autocomplete="new-password">
                  </div>
                  <div class="cc-field">
                    <label for="repeat">Passwort wiederholen</label>
                    <input id="repeat" class="cc-input" #repeat type="password" autocomplete="new-password">
                  </div>

                  @if (errorMessage) {
                    <div class="cc-msg cc-msg-error" role="alert">{{ errorMessage }}</div>
                  }

                  <button type="submit" class="cc-btn auth-button" [disabled]="sending">
                    @if (sending) { <app-carabiner-spinner label="Passwort wird gespeichert" />Speichert … } @else { Passwort speichern }
                  </button>
                </form>
              }
              @case ('done') {
                <h2 class="cc-h2 auth-title">Geschafft!</h2>
                <p>Dein neues Passwort ist gespeichert und du bist angemeldet. Auf anderen Geräten musst du dich neu anmelden.</p>
                <a routerLink="/home" class="cc-btn auth-button">Los geht's</a>
              }
              @default {
                <h2 class="cc-h2 auth-title">{{ state === 'expired' ? 'Link abgelaufen' : 'Link ungültig' }}</h2>
                <p>{{ errorMessage }}</p>
                <a routerLink="/passwort-vergessen" class="cc-btn auth-button">Neuen Link anfordern</a>
              }
            }
          </div>
        </div>
      </app-page-band>
    </section>
  `,
  styleUrl: '../auth.css'
})
export class ResetPasswordComponent implements OnInit {
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  state: 'form' | 'done' | 'expired' | 'invalid' = 'form';
  sending = false;
  errorMessage = '';
  /** Token aus dem Link – wird gleich aus der Adresszeile entfernt, damit er nicht im Verlauf bleibt. */
  private token = '';

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';
    if (!this.token) {
      this.state = 'invalid';
      this.errorMessage = 'Im Link fehlt der Code. Öffne den Link bitte direkt aus der E-Mail.';
      return;
    }
    this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }

  /** Prüft die Eingaben im Browser und setzt dann das neue Passwort. */
  submit(password: string, repeat: string): void {
    if (this.sending) return;
    this.errorMessage = '';
    if (password.length < MIN_LENGTH) {
      this.errorMessage = `Das Passwort braucht mindestens ${MIN_LENGTH} Zeichen.`;
      return;
    }
    if (password !== repeat) {
      this.errorMessage = 'Die beiden Passwörter stimmen nicht überein.';
      return;
    }

    this.sending = true;
    this.auth.resetPassword(this.token, password).subscribe({
      next: () => {
        this.sending = false;
        this.state = 'done';
      },
      error: (err: HttpErrorResponse) => {
        this.sending = false;
        const code = err.error?.code;
        if (code === 'expired' || code === 'invalid') {
          this.state = code;
          this.errorMessage = err.error?.error ?? 'Der Link ist nicht mehr gültig. Fordere einen neuen an.';
        } else if (err.status === 429) {
          this.errorMessage = 'Zu viele Versuche. Bitte warte eine Minute.';
        } else {
          this.errorMessage = 'Das hat nicht geklappt. Bitte versuche es noch einmal.';
        }
      }
    });
  }
}
