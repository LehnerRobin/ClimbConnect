import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { pageTitle } from '../../title.strategy';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { UserService, PublicProfile } from '../../../services/user.service';
import { PageBandComponent } from '../../shared/page-band.component';
import { ascentStatusClass, gradeClass as gradeColorClass } from '../../shared/design-utils';

@Component({
  selector: 'app-public-profile',
  standalone: true,
  imports: [CommonModule, RouterLink, PageBandComponent],
  templateUrl: './public-profile.component.html',
  styleUrl: './public-profile.component.css'
})
export class PublicProfileComponent implements OnInit {

  profile?: PublicProfile;
  loading = true;
  errorMessage = '';

  /** Tab-Titel mit dem Benutzernamen (#506). */
  private titleService = inject(Title);

  constructor(
    private activatedRoute: ActivatedRoute,
    private userService: UserService
  ) {}

  private destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    // Auf jede neue ID reagieren – Profil → anderes Profil verwendet die Seite weiter (#566)
    this.activatedRoute.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => this.openProfile(Number(params.get('id'))));
  }

  /** Lädt ein Profil; vorher das vorige zurücksetzen (#566). */
  private openProfile(id: number): void {
    this.profile = undefined;
    this.loading = true;
    this.errorMessage = '';
    if (!id) {
      this.errorMessage = 'Ungültige User-ID.';
      this.loading = false;
      return;
    }

    // Gradskala kommt zentral aus dem UserService (ohne Login: französisch)
    this.userService.getPreferredScale().subscribe(scale => this.loadProfile(id, scale));
  }

  private loadProfile(id: number, scale: string): void {
    this.userService.getPublicProfile(id, scale).subscribe({
      next: (data) => {
        this.profile = data;
        this.loading = false;
        this.titleService.setTitle(pageTitle(data.username));
      },
      error: () => {
        this.errorMessage = 'Profil konnte nicht geladen werden.';
        this.loading = false;
      }
    });
  }

  statusLabel(status: string): string {
    const map: Record<string, string> = {
      Rotpunkt: 'Rotpunkt',
      Flash:    'Flash',
      Onsight:  'Onsight',
      Projekt:  'Projekt',
      Toprope:  'Toprope'
    };
    return map[status] ?? status;
  }

  /** Farbige Status-Plakette (Rotpunkt, Flash, Onsight, Projekt) aus dem neuen Design. */
  statusClass(status: string): string {
    return ascentStatusClass(status);
  }

  /** Klassen für den farbigen Grad-Kreis. */
  gradeClass(grade: string | null | undefined): string {
    return 'cc-grade ' + gradeColorClass(grade);
  }
}
