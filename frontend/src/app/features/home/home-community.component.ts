import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { RouterLink } from '@angular/router';

/**
 * Community-Abschnitt der Startseite: Überschrift „Gemeinsam am Fels" mit Link zu den
 * Sessions und drei Schritten (Gebiet finden, Session planen, Begehungen eintragen).
 *
 * Reine Anzeige-Komponente ohne Daten – ausgelagert, damit die Styles der
 * Startseite übersichtlich (und unter dem CSS-Budget von 20 kB) bleiben.
 */
@Component({
  selector: 'app-home-community',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-community.component.html',
  styleUrl: './home-community.component.css'
})
export class HomeCommunityComponent {
  /** Angemeldet → Schritt 3 führt ins Logbuch, sonst zur Registrierung. */
  readonly loggedIn = inject(AuthService).isAuthenticated();
}
