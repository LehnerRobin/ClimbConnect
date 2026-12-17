import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { AreasService } from '../../services/areas.service';
import { GradeService } from '../../services/grade.service';
import { UserService } from '../../services/user.service';
import { ProgressFormComponent } from '../features/progress/progress-form.component';
import { AppointmentFormComponent } from '../features/appointments/appointment-form.component';
import { UserProfileComponent } from '../user-profile/user-profile.component';
import { AuthService } from '../../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AppointmentDetailComponent } from '../features/appointments/appointment-detail.component';
import { SimpleChange } from '@angular/core';
import { SafetyReportsComponent } from './safety-reports.component';
import { TopoEditorComponent } from '../admin/topos/topo-editor.component';
import { LoginComponent } from '../features/auth/login/login.component';
import { RegisterComponent } from '../features/auth/register/register.component';
import { ForgotPasswordComponent } from '../features/auth/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from '../features/auth/reset-password/reset-password.component';

/**
 * Karabiner als Lade-Symbol bei Aktionen (#551, OpenSpec karabiner-ladesymbol).
 * Gemeinsame Prüfungen: Während der Anfrage zeigt der Knopf den Karabiner und ist gesperrt,
 * ein zweiter Klick schickt nichts, nach einem Fehler ist der Knopf wieder klickbar.
 */

/** Der Knopf, der gerade den Karabiner zeigt (oder null). */
export function busyButton(root: HTMLElement): HTMLButtonElement | null {
  return root.querySelector('app-carabiner-spinner')?.closest('button') ?? null;
}

/** yyyy-MM-dd für heute + n Tage (Ortszeit). */
function dayFromToday(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

describe('Karabiner: Begehung eintragen (#551)', () => {
  let request: Subject<unknown>;
  let createProgress: jasmine.Spy;

  function create(): ComponentFixture<ProgressFormComponent> {
    request = new Subject();
    createProgress = jasmine.createSpy('createProgress').and.returnValue(request.asObservable());
    TestBed.configureTestingModule({
      imports: [ProgressFormComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: { createProgress } },
        { provide: GradeService, useValue: { getGrades: () => of([]) } },
        { provide: UserService, useValue: { getPreferredScale: () => of('french') } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap({ routeId: '5', routeName: 'Testroute' }) } } }
      ]
    });
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(ProgressFormComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('zeigt beim Speichern den Karabiner, sperrt den Knopf und schickt bei zwei Klicks nur eine Anfrage', () => {
    const fixture = create();
    fixture.componentInstance.submit();
    fixture.componentInstance.submit();
    fixture.detectChanges();

    const btn = busyButton(fixture.nativeElement);
    expect(btn).not.toBeNull();
    expect(btn!.disabled).toBeTrue();
    expect(btn!.textContent).toContain('Speichert …');
    expect(createProgress).toHaveBeenCalledTimes(1);
  });

  it('ist nach einem Fehler wieder klickbar und ohne Karabiner', () => {
    const fixture = create();
    fixture.componentInstance.submit();
    request.error({ error: { error: 'kaputt' } });
    fixture.detectChanges();

    expect(busyButton(fixture.nativeElement)).toBeNull();
    const save = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'))
      .find(b => b.textContent!.includes('Begehung speichern'))!;
    expect(save.disabled).toBeFalse();
    expect(fixture.componentInstance.errorMessage).toBe('kaputt');
  });
});

describe('Karabiner: Session planen (#551)', () => {
  let request: Subject<{ id: number }>;
  let createAppointment: jasmine.Spy;

  function create(): ComponentFixture<AppointmentFormComponent> {
    request = new Subject();
    createAppointment = jasmine.createSpy('createAppointment').and.returnValue(request.asObservable());
    TestBed.configureTestingModule({
      imports: [AppointmentFormComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: { createAppointment, getAreas: () => of([]), getAppointmentById: () => of({}) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '31' }), queryParamMap: convertToParamMap({}) } } }
      ]
    });
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(AppointmentFormComponent);
    fixture.detectChanges();
    const form = fixture.componentInstance.form;
    form.title = 'Abendsession';
    form.date = dayFromToday(3);
    form.time = '18:00';
    return fixture;
  }

  it('zeigt beim Speichern den Karabiner, sperrt den Knopf und schickt bei zwei Klicks nur eine Anfrage', () => {
    const fixture = create();
    fixture.componentInstance.saveAppointment();
    fixture.componentInstance.saveAppointment();
    fixture.detectChanges();

    const btn = busyButton(fixture.nativeElement);
    expect(btn?.disabled).toBeTrue();
    expect(btn?.textContent).toContain('Speichert …');
    expect(createAppointment).toHaveBeenCalledTimes(1);
  });

  it('ist nach einem Fehler wieder klickbar und ohne Karabiner', () => {
    const fixture = create();
    fixture.componentInstance.saveAppointment();
    request.error({ status: 500 });
    fixture.detectChanges();

    expect(busyButton(fixture.nativeElement)).toBeNull();
    const submit = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(submit.disabled).toBeFalse();
  });
});

describe('Karabiner: Konto-Einstellungen (#551)', () => {
  let profileReq: Subject<{ bio: string | null; preferredGradeScale: string | null }>;
  let passwordReq: Subject<void>;
  let updateProfile: jasmine.Spy;
  let changePassword: jasmine.Spy;

  function create(): UserProfileComponent {
    profileReq = new Subject();
    passwordReq = new Subject();
    updateProfile = jasmine.createSpy('updateProfile').and.returnValue(profileReq.asObservable());
    changePassword = jasmine.createSpy('changePassword').and.returnValue(passwordReq.asObservable());
    TestBed.configureTestingModule({
      imports: [UserProfileComponent],
      providers: [
        provideRouter([]),
        { provide: UserService, useValue: { updateProfile, changePassword } },
        { provide: AreasService, useValue: {} },
        { provide: AuthService, useValue: { isAuthenticated: () => true, getToken: () => null } },
        { provide: GradeService, useValue: {} },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap({}) } } }
      ]
    });
    // Nur die Logik der Knöpfe – ohne ngOnInit (das lädt Statistik, Diagramme …)
    const page = TestBed.createComponent(UserProfileComponent).componentInstance;
    page.user = { ...page.user, bio: 'Hallo', preferredGradeScale: 'french' };
    return page;
  }

  it('„Profil speichern“: gesperrt während der Anfrage, nur eine Anfrage bei zwei Klicks, nach Fehler wieder frei', () => {
    const page = create();
    page.saveProfile();
    page.saveProfile();
    expect(page.savingProfile).toBeTrue();
    expect(updateProfile).toHaveBeenCalledTimes(1);

    profileReq.error({ error: { error: 'kaputt' } });
    expect(page.savingProfile).toBeFalse();
    expect(page.saveError).toBe('kaputt');
  });

  it('„Passwort ändern“: gesperrt während der Anfrage, nur eine Anfrage bei zwei Klicks, nach Fehler wieder frei', () => {
    const page = create();
    page.passwordForm = { current: 'alt-passwort', newPw: 'neues-passwort', confirm: 'neues-passwort' };
    page.changePassword();
    page.changePassword();
    expect(page.changingPassword).toBeTrue();
    expect(changePassword).toHaveBeenCalledTimes(1);

    passwordReq.error({ error: { error: 'falsch' } });
    expect(page.changingPassword).toBeFalse();
    expect(page.passwordError).toBe('falsch');
  });
});

describe('Karabiner: Anmelden und Registrieren (#551)', () => {
  it('Anmelden: Karabiner + „Meldet an …“, zweites Absenden schickt nichts, nach 401 wieder klickbar', () => {
    const req = new Subject<unknown>();
    const login = jasmine.createSpy('login').and.returnValue(req.asObservable());
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: { login } }]
    });
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const form = root.querySelector('form')!;
    (root.querySelector('input[type="email"], input[name="email"], #email') as HTMLInputElement).value = 'a@b.at';
    (root.querySelector('input[type="password"]') as HTMLInputElement).value = 'geheim123';

    form.dispatchEvent(new Event('submit'));
    form.dispatchEvent(new Event('submit')); // z. B. Enter ein zweites Mal
    fixture.detectChanges();
    expect(login).toHaveBeenCalledTimes(1);
    const btn = busyButton(root)!;
    expect(btn.disabled).toBeTrue();
    expect(btn.textContent).toContain('Meldet an …');

    req.error(new HttpErrorResponse({ status: 401 }));
    fixture.detectChanges();
    expect(busyButton(root)).toBeNull();
    expect(root.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBeFalse();
    expect(fixture.componentInstance.errorMessage).toContain('falsch');
  });

  it('Registrieren: Karabiner + „Erstellt Konto …“, nach Fehler wieder klickbar', () => {
    const req = new Subject<unknown>();
    const register = jasmine.createSpy('register').and.returnValue(req.asObservable());
    TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: { register } }]
    });
    const fixture = TestBed.createComponent(RegisterComponent);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.register('kletterer', 'a@b.at', 'geheim123', 'geheim123');
    page.register('kletterer', 'a@b.at', 'geheim123', 'geheim123');
    fixture.detectChanges();
    expect(register).toHaveBeenCalledTimes(1);
    expect(busyButton(fixture.nativeElement)?.textContent).toContain('Erstellt Konto …');

    req.error(new HttpErrorResponse({ status: 0 }));
    fixture.detectChanges();
    expect(busyButton(fixture.nativeElement)).toBeNull();
    expect(page.submitting).toBeFalse();
  });

  it('Passwort vergessen: Karabiner + „Sendet …“ während der Anfrage', () => {
    const req = new Subject<{ message: string }>();
    TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: { forgotPassword: () => req.asObservable() } }]
    });
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    fixture.detectChanges();
    fixture.componentInstance.submit('a@b.at');
    fixture.detectChanges();
    const btn = busyButton(fixture.nativeElement);
    expect(btn?.disabled).toBeTrue();
    expect(btn?.textContent).toContain('Sendet …');
  });

  it('Neues Passwort setzen: Karabiner + „Speichert …“ während der Anfrage', () => {
    const req = new Subject<unknown>();
    TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { resetPassword: () => req.asObservable() } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ token: 'abc' }) } } }
      ]
    });
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(ResetPasswordComponent);
    fixture.detectChanges();
    fixture.componentInstance.submit('NeuesPasswort1', 'NeuesPasswort1');
    fixture.detectChanges();
    const btn = busyButton(fixture.nativeElement);
    expect(btn?.disabled).toBeTrue();
    expect(btn?.textContent).toContain('Speichert …');
  });
});

describe('Karabiner: Session beitreten (#551)', () => {
  it('zeigt beim Beitreten den Karabiner + „Speichert …“, Knopf gesperrt, nach Fehler wieder „Beitreten“', () => {
    TestBed.configureTestingModule({
      imports: [AppointmentDetailComponent],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { getUserId: () => 7, hasRole: () => false, isAuthenticated: () => true, getToken: () => null, getUsername: () => 'momo' } },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '5' })), snapshot: { paramMap: convertToParamMap({ id: '5' }), queryParamMap: convertToParamMap({}), fragment: null } } }
      ]
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AppointmentDetailComponent);
    fixture.componentRef.setInput('id', '5');
    fixture.detectChanges();
    const future = new Date(Date.now() + 3 * 86_400_000).toISOString();
    http.match(r => /\/appointments\/5(\?|$)/.test(r.url) && r.method === 'GET').forEach(r => r.flush({
      id: 5, areaId: 41, title: 'Abendsession', date: future, participants: [], participantCount: 1,
      minParticipants: 2, maxParticipants: 4, createdByUserId: 99
    }));
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const join = Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(b => b.textContent!.includes('Beitreten'))!;
    join.click();
    join.click();
    fixture.detectChanges();

    const busy = busyButton(root)!;
    expect(busy.disabled).toBeTrue();
    expect(busy.textContent).toContain('Speichert …');
    expect(busy.querySelector('[role="status"]')?.textContent).toContain('Beitreten läuft');
    const posts = http.match(r => r.method === 'POST');
    expect(posts.length).toBe(1);

    posts[0].flush({ error: 'kaputt' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(busyButton(root)).toBeNull();
    expect(Array.from(root.querySelectorAll<HTMLButtonElement>('button')).some(b => b.textContent!.includes('Beitreten') && !b.disabled)).toBeTrue();
  });
});

describe('Karabiner: Uploads (#551)', () => {
  it('Safety-Report: Karabiner + „Sendet …“ während die Meldung (mit Foto) gesendet wird', () => {
    TestBed.configureTestingModule({
      imports: [SafetyReportsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: AuthService, useValue: { isAuthenticated: () => true } }]
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(SafetyReportsComponent);
    const c = fixture.componentInstance;
    c.areaId = 7;
    c.ngOnChanges({ areaId: new SimpleChange(undefined, 7, true) });
    http.match(() => true).forEach(r => r.flush([]));
    c.showForm = true;
    c.text = 'Haken locker';
    fixture.detectChanges();

    c.submit();
    c.submit();
    fixture.detectChanges();
    const btn = busyButton(fixture.nativeElement)!;
    expect(btn.disabled).toBeTrue();
    expect(btn.textContent).toContain('Sendet …');
    expect(http.match(r => r.method === 'POST').length).toBe(1);
  });

  it('Topo-Wandfoto (Admin): Karabiner + „Lädt hoch …“ im Upload-Knopf', () => {
    TestBed.configureTestingModule({
      imports: [TopoEditorComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(TopoEditorComponent);
    const c = fixture.componentInstance;
    c.selectSector(5);
    http.match(r => r.url.includes('/sectors/5/topos')).forEach(r => r.flush([]));
    http.match(r => r.url.includes('/sectors/5/routes')).forEach(r => r.flush([]));
    c.uploading = true;
    fixture.detectChanges();
    const label = (fixture.nativeElement as HTMLElement).querySelector('.upload-btn')!;
    expect(label.querySelector('app-carabiner-spinner')).not.toBeNull();
    expect(label.textContent).toContain('Lädt hoch …');
  });
});
