import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { ForgotPasswordComponent } from './forgot-password.component';
import { AuthService } from '../../../../services/auth.service';

/** Seite „Passwort vergessen“ (#436). */
describe('ForgotPasswordComponent', () => {
  function create(forgot: jasmine.Spy) {
    TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [{ provide: AuthService, useValue: { forgotPassword: forgot } }]
    });
    TestBed.overrideComponent(ForgotPasswordComponent, { set: { template: '' } });
    return TestBed.createComponent(ForgotPasswordComponent).componentInstance;
  }

  it('schickt die getrimmte Adresse und zeigt die neutrale Antwort', () => {
    const forgot = jasmine.createSpy().and.returnValue(of({ message: 'Falls ein Konto …' }));
    const c = create(forgot);
    c.submit('  a@b.at ');
    expect(forgot).toHaveBeenCalledWith('a@b.at');
    expect(c.sent).toBe('Falls ein Konto …');
  });

  it('ungültige Adresse wird nicht abgeschickt', () => {
    const forgot = jasmine.createSpy();
    const c = create(forgot);
    c.submit('keine-adresse');
    expect(forgot).not.toHaveBeenCalled();
    expect(c.errorMessage).toContain('gültige E-Mail');
  });

  it('meldet zu viele Versuche', () => {
    const c = create(jasmine.createSpy().and.returnValue(throwError(() => new HttpErrorResponse({ status: 429 }))));
    c.submit('a@b.at');
    expect(c.sent).toBe('');
    expect(c.errorMessage).toContain('Zu viele Versuche');
  });
});
