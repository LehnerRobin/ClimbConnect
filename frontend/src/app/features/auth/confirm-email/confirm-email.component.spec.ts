import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ConfirmEmailComponent } from './confirm-email.component';
import { AuthService } from '../../../../services/auth.service';

/** Bestätigungsseite für den Link aus der E-Mail (#243). */
describe('ConfirmEmailComponent', () => {
  function create(token: string | null, confirm: () => unknown) {
    const router = jasmine.createSpyObj('Router', ['navigate']);
    TestBed.configureTestingModule({
      imports: [ConfirmEmailComponent],
      providers: [
        { provide: AuthService, useValue: { confirmEmail: confirm, resendConfirmation: () => of({ message: '' }) } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(token ? { token } : {}) } } },
        { provide: Router, useValue: router }
      ]
    });
    TestBed.overrideComponent(ConfirmEmailComponent, { set: { template: '' } });
    const component = TestBed.createComponent(ConfirmEmailComponent).componentInstance;
    component.ngOnInit();
    return { component, router };
  }

  it('bestätigt mit dem Token und entfernt ihn aus der Adresszeile', () => {
    const confirm = jasmine.createSpy().and.returnValue(of({ token: 'jwt' }));
    const { component, router } = create('abc', confirm);
    expect(confirm).toHaveBeenCalledWith('abc');
    expect(component.state).toBe('done');
    expect(router.navigate).toHaveBeenCalledWith([], { queryParams: {}, replaceUrl: true });
  });

  it('bietet bei abgelaufenem Link "erneut senden" an', () => {
    const error = new HttpErrorResponse({ status: 400, error: { code: 'expired', email: 'a@b.at' } });
    const { component } = create('abc', () => throwError(() => error));
    expect(component.state).toBe('expired');
    expect(component.email).toBe('a@b.at');
  });

  it('meldet einen ungültigen Link', () => {
    const error = new HttpErrorResponse({ status: 400, error: { code: 'invalid', error: 'Ungültig' } });
    const { component } = create('abc', () => throwError(() => error));
    expect(component.state).toBe('invalid');
    expect(component.message).toBe('Ungültig');
  });

  it('ohne Token im Link wird nichts abgeschickt', () => {
    const confirm = jasmine.createSpy();
    const { component } = create(null, confirm);
    expect(confirm).not.toHaveBeenCalled();
    expect(component.state).toBe('invalid');
  });
});
