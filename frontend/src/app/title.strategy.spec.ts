import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, TitleStrategy, provideRouter } from '@angular/router';
import { ClimbConnectTitleStrategy, START_TITLE, pageTitle } from './title.strategy';
import { routes } from './app.routes';

@Component({ template: '' })
class EmptyComponent {}

/** Eigener Tab-Titel pro Seite (#506, OpenSpec tab-titel). */
describe('ClimbConnectTitleStrategy', () => {
  let router: Router;
  let title: Title;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'home', component: EmptyComponent },
          { path: 'appointments', title: 'Sessions', component: EmptyComponent },
          { path: 'areas', title: 'Klettergebiete', component: EmptyComponent }
        ]),
        { provide: TitleStrategy, useClass: ClimbConnectTitleStrategy }
      ]
    });
    router = TestBed.inject(Router);
    title = TestBed.inject(Title);
  });

  it('baut das Format „Name · ClimbConnect“', () => {
    expect(pageTitle('Steinbruch Dörnbach')).toBe('Steinbruch Dörnbach · ClimbConnect');
  });

  it('setzt für eine Route mit title „Sessions · ClimbConnect“', async () => {
    await router.navigateByUrl('/appointments');
    expect(title.getTitle()).toBe('Sessions · ClimbConnect');
  });

  it('wechselt den Titel beim Seitenwechsel', async () => {
    await router.navigateByUrl('/appointments');
    await router.navigateByUrl('/areas');
    expect(title.getTitle()).toBe('Klettergebiete · ClimbConnect');
  });

  it('lässt den Titel bei reinen Query-Änderungen (?tab=…) unverändert (#502)', async () => {
    await router.navigateByUrl('/areas');
    title.setTitle('Steinbruch Dörnbach · ClimbConnect');   // z. B. von einer Detailseite gesetzt
    await router.navigateByUrl('/areas?tab=routen');
    expect(title.getTitle()).toBe('Steinbruch Dörnbach · ClimbConnect');
  });

  it('setzt für eine Route ohne title den Starttitel', async () => {
    await router.navigateByUrl('/appointments');
    await router.navigateByUrl('/home');
    expect(title.getTitle()).toBe(START_TITLE);
  });
});

describe('app.routes – Tab-Titel (#506)', () => {
  it('jede nachgeladene Seite hat einen title', () => {
    const ohneTitel = routes
      .filter(r => r.loadComponent && !r.title)
      .map(r => r.path);
    expect(ohneTitel).toEqual([]);
  });

  it('die Startseite hat keinen eigenen title (bekommt den Starttitel)', () => {
    expect(routes.find(r => r.path === 'home')?.title).toBeUndefined();
  });
});
