import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import { of } from 'rxjs';
import { PublicProfileComponent } from './public-profile.component';
import { UserService } from '../../../services/user.service';

/** Öffentliches Profil: deutsches Datum, keine Null-Anzeige (#610). */
describe('PublicProfileComponent', () => {
  registerLocaleData(localeDe, 'de');

  function render(recentAscents: object[]): HTMLElement {
    TestBed.configureTestingModule({
      imports: [PublicProfileComponent],
      providers: [
        provideRouter([]),
        { provide: UserService, useValue: { getPreferredScale: () => of('french'), getPublicProfile: () => of({ id: 4, username: 'momo', memberSince: '2026-12-16', recentAscents }) } },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '4' })), snapshot: { paramMap: convertToParamMap({ id: '4' }) } } }
      ]
    });
    const fixture = TestBed.createComponent(PublicProfileComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('zeigt „Mitglied seit Dezember 2026“ statt „2026-12-16“', () => {
    const lead = render([]).querySelector('.cc-lead')!.textContent!.trim();
    expect(lead).toBe('Mitglied seit Dezember 2026');
  });

  it('zeigt ohne Begehungen keinen „0 Einträge“-Chip, aber den Hinweistext', () => {
    const el = render([]);
    expect(el.querySelector('.ascents .cc-chip')).toBeNull();
    expect(el.textContent).toContain('Noch keine Begehungen eingetragen.');
  });
});
