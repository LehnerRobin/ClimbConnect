import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ResetPasswordComponent } from './reset-password.component';
import { AuthService } from '../../../../services/auth.service';

/** Seite „Neues Passwort“ für den Link aus der Rücksetz-Mail (#436). */
describe('ResetPasswordComponent', () => {
  function create(token: string | null, reset: jasmine.Spy = jasmine.createSpy()) {
    const router = jasmine.createSpyObj('Router', ['navigate']);
    TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [
        { provide: AuthService, useValue: { resetPassword: reset } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(token ? { token } : {}) } } },
        { provide: Router, useValue: router }
      ]
    });
    TestBed.overrideComponent(ResetPasswordComponent, { set: { template: '' } });
    const component = TestBed.createComponent(ResetPasswordComponent).componentInstance;
    component.ngOnInit();
    return { component, router, reset };
  }

  it('entfernt den Token aus der Adresszeile und setzt das Passwort', () => {
    const { component, router, reset } = create('abc', jasmine.createSpy().and.returnValue(of({ token: 'jwt' })));
    expect(router.navigate).toHaveBeenCalledWith([], { queryParams: {}, replaceUrl: true });
    component.submit('NeuesPasswort1', 'NeuesPasswort1');
    expect(reset).toHaveBeenCalledWith('abc', 'NeuesPasswort1');
    expect(component.state).toBe('done');
  });

  it('zu kurzes Passwort wird nicht abgeschickt', () => {
    const { component, reset } = create('abc');
    component.submit('kurz', 'kurz');
    expect(reset).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('mindestens 8');
  });

  it('unterschiedliche Passwörter werden nicht abgeschickt', () => {
    const { component, reset } = create('abc');
    component.submit('Passwort123', 'Passwort124');
    expect(reset).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('stimmen nicht überein');
  });

  it('abgelaufener Link bietet einen neuen an', () => {
    const error = new HttpErrorResponse({ status: 400, error: { code: 'expired', error: 'Abgelaufen' } });
    const { component } = create('abc', jasmine.createSpy().and.returnValue(throwError(() => error)));
    component.submit('Passwort123', 'Passwort123');
    expect(component.state).toBe('expired');
    expect(component.errorMessage).toBe('Abgelaufen');
  });

  it('benutzter Link gilt als ungültig', () => {
    const error = new HttpErrorResponse({ status: 400, error: { code: 'invalid', error: 'Schon benutzt' } });
    const { component } = create('abc', jasmine.createSpy().and.returnValue(throwError(() => error)));
    component.submit('Passwort123', 'Passwort123');
    expect(component.state).toBe('invalid');
  });

  it('ohne Token im Link wird kein Formular gezeigt', () => {
    const { component, router } = create(null);
    expect(component.state).toBe('invalid');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
