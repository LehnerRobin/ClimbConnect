import { Component, OnInit, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../services/auth.service';
import { PageBandComponent } from '../../../shared/page-band.component';
import { ResendConfirmationComponent } from '../resend-confirmation.component';

/**
 * Ziel des Links aus der Bestätigungs-Mail (#243): /confirm-email?token=…
 * Bestätigt die Adresse, meldet an und leitet zur Startseite weiter.
 */
@Component({
  selector: 'app-confirm-email',
  standalone: true,
  imports: [RouterLink, PageBandComponent, ResendConfirmationComponent],
  template: `
    <section class="auth-page">
      <app-page-band image="/assets/home/hero-kletterinnen.jpg" position="40% center" size="tall">
        <div class="auth-layout">
          <div class="auth-intro">
            <p class="cc-eyebrow">ClimbConnect</p>
            <h1 class="cc-h1">E-Mail <em>bestätigen</em></h1>
          </div>
          <div class="auth-card" aria-live="polite">
            @switch (state) {
              @case ('working') { <p class="cc-lead">Einen Moment, wir bestätigen deine Adresse…</p> }
              @case ('done') {
                <h2 class="cc-h2 auth-title">Geschafft!</h2>
                <p>Deine E-Mail-Adresse ist bestätigt und du bist angemeldet.</p>
                <a routerLink="/home" class="cc-btn auth-button">Los geht's</a>
              }
              @case ('expired') {
                <h2 class="cc-h2 auth-title">Link abgelaufen</h2>
                <p>Der Link war nur 24 Stunden gültig. Fordere einfach einen neuen an:</p>
                <app-resend-confirmation [email]="email" />
              }
              @default {
                <h2 class="cc-h2 auth-title">Das hat nicht geklappt</h2>
                <p>{{ message }}</p>
                <p class="auth-switch">Schon bestätigt? <a routerLink="/login">Zur Anmeldung</a></p>
              }
            }
          </div>
        </div>
      </app-page-band>
    </section>
  `,
  styleUrl: '../auth.css'
})
export class ConfirmEmailComponent implements OnInit {
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  state: 'working' | 'done' | 'expired' | 'invalid' = 'working';
  message = '';
  /** Adresse aus der "abgelaufen"-Antwort – für "erneut senden". */
  email = '';

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.state = 'invalid';
      this.message = 'Im Link fehlt der Bestätigungs-Code. Öffne den Link bitte direkt aus der E-Mail.';
      return;
    }
    this.auth.confirmEmail(token).subscribe({
      next: () => {
        this.state = 'done';
        // Token aus der Adresszeile entfernen, damit er nicht im Verlauf bleibt
        this.router.navigate([], { queryParams: {}, replaceUrl: true });
      },
      error: (err: HttpErrorResponse) => {
        if (err.error?.code === 'expired') {
          this.state = 'expired';
          this.email = err.error?.email ?? '';
        } else {
          this.state = 'invalid';
          this.message = err.error?.error ?? 'Der Link ist ungültig oder wurde schon benutzt.';
        }
      }
    });
  }
}
