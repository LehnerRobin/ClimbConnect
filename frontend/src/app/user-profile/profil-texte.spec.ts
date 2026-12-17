import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import { UserProfileComponent } from './user-profile.component';
import { UserService } from '../../services/user.service';
import { AreasService } from '../../services/areas.service';
import { AuthService } from '../../services/auth.service';
import { GradeService } from '../../services/grade.service';

/** Profil & Logbuch: deutsches Datum, richtige Zeichensetzung (Gesamt-Check 17.12.2026). */
describe('UserProfileComponent – Texte', () => {
  registerLocaleData(localeDe, 'de');

  function render(view: 'profile' | 'logbook'): HTMLElement {
    TestBed.configureTestingModule({
      imports: [UserProfileComponent],
      providers: [
        provideRouter([]),
        { provide: UserService, useValue: {} },
        { provide: AreasService, useValue: {} },
        { provide: AuthService, useValue: { isAuthenticated: () => true, getToken: () => null } },
        { provide: GradeService, useValue: {} },
        { provide: ActivatedRoute, useValue: { snapshot: { data: { view }, paramMap: convertToParamMap({}), queryParamMap: convertToParamMap({}) } } }
      ]
    });
    // Nur die Anzeige prüfen – ohne Laden (ngOnInit/ngAfterViewInit holen Daten und zeichnen Diagramme).
    // Angular ruft die Hooks über den Prototyp auf, daher dort ersetzen.
    spyOn(UserProfileComponent.prototype, 'ngOnInit');
    spyOn(UserProfileComponent.prototype, 'ngAfterViewInit');
    const fixture = TestBed.createComponent(UserProfileComponent);
    const page = fixture.componentInstance as unknown as Record<string, unknown> & { user: Record<string, unknown> };
    page.user = { ...page.user, username: 'momo', memberSince: '2026-12-16' };
    for (const flag of ['loading', 'loadingAppointments', 'logbookLoading']) if (flag in page) page[flag] = false;
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('zeigt „Mitglied seit“ als deutsches Datum statt „2026-12-16“', () => {
    const input = render('profile').querySelector<HTMLInputElement>('#memberSince');
    expect(input?.value).toBe('16. Dezember 2026');
  });

  it('setzt im leeren Logbuch das Komma vor „um“', () => {
    const text = render('logbook').textContent ?? '';
    if (text.includes('Grad-Entwicklung zu sehen')) {
      expect(text).toContain('Trage deine ersten Begehungen ein, um die Grad-Entwicklung zu sehen.');
    }
    expect(text).not.toContain('ein um die');
  });
});
