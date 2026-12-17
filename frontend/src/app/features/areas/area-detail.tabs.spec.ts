import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, ParamMap, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { AreaDetailComponent, parseAreaTab } from './area-detail.component';
import { environment } from '../../../environments/environment';

/** Gebietsseite in Reitern: Übersicht · Routen · Sessions · Anreise (#502, OpenSpec gebiet-reiter). */

describe('parseAreaTab (#502)', () => {
  it('nimmt bekannte Reiter, sonst „Übersicht“', () => {
    expect(parseAreaTab('sessions')).toBe('sessions');
    expect(parseAreaTab('routen')).toBe('routen');
    expect(parseAreaTab('xyz')).toBe('uebersicht');
    expect(parseAreaTab(null)).toBe('uebersicht');
  });
});

describe('AreaDetailComponent – Reiter (#502)', () => {
  let fixture: ComponentFixture<AreaDetailComponent>;
  let el: HTMLElement;
  let query: BehaviorSubject<ParamMap>;

  function open(tab: string | null, fragment: string | null = null): void {
    query = new BehaviorSubject(convertToParamMap(tab ? { tab } : {}));
    TestBed.configureTestingModule({
      imports: [AreaDetailComponent],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: '41' })),
            queryParamMap: query.asObservable(),
            get snapshot() { return { paramMap: convertToParamMap({ id: '41' }), queryParamMap: query.value, fragment }; }
          }
        }
      ]
    });
    const http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AreaDetailComponent);
    fixture.detectChanges();
    http.match(r => r.url === `${environment.apiUrl}/api/areas/41`)
      .forEach(r => r.flush({ id: 41, name: 'Steinbruch Dörnbach', approach: '10 min vom Parkplatz', parking: 'Wanderparkplatz' }));
    http.match(r => r.url.endsWith('/api/areas/41/sectors')).forEach(r => r.flush([{ id: 6, areaId: 41, name: 'Linker Sektor' }]));
    http.match(r => /\/sectors\/6\/routes/.test(r.url)).forEach(r => r.flush([{ id: 1, sectorId: 6, name: 'Kante' }, { id: 2, sectorId: 6, name: 'Riss' }]));
    http.match(r => /\/areas\/41\/appointments/.test(r.url)).forEach(r => r.flush([]));
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  }

  const selected = () => Array.from(el.querySelectorAll('[role="tab"][aria-selected="true"]')).map(t => t.textContent!.trim());

  it('öffnet ohne ?tab= die Übersicht mit Sektoren und Routenanzahl', () => {
    open(null);
    expect(selected()).toEqual(['Übersicht']);
    expect(el.querySelector('.sector-summary')?.textContent).toContain('Linker Sektor');
    expect(el.querySelector('.sector-summary')?.textContent).toContain('2 Routen');
    expect(el.querySelector('.routes-section')).toBeNull();
  });

  it('?tab=sessions zeigt nur den Sessions-Bereich', () => {
    open('sessions');
    expect(selected()).toEqual(['Sessions']);
    expect(el.querySelector('#sessions-title')).not.toBeNull();
    expect(el.querySelector('.routes-section')).toBeNull();
    expect(el.querySelector('.area-infos')).toBeNull();
  });

  it('?tab=anreise zeigt Gebietsinfos und keine Routenliste', () => {
    open('anreise');
    expect(el.querySelector('.area-infos')?.textContent).toContain('Wanderparkplatz');
    expect(el.querySelector('.routes-section')).toBeNull();
  });

  it('unbekannter Reiter (?tab=xyz) zeigt die Übersicht', () => {
    open('xyz');
    expect(selected()).toEqual(['Übersicht']);
  });

  it('der alte Link …#sektoren öffnet „Routen“', () => {
    open(null, 'sektoren');
    expect(selected()).toEqual(['Routen']);
    expect(el.querySelector('#sektoren')).not.toBeNull();
  });

  it('hat genau einen gewählten Reiter, der zu seinem Bereich gehört (WAI-ARIA)', () => {
    open('routen');
    const tabs = Array.from(el.querySelectorAll('[role="tab"]'));
    expect(tabs.length).toBe(4);
    expect(selected().length).toBe(1);
    const active = el.querySelector('[role="tab"][aria-selected="true"]')!;
    expect(active.getAttribute('aria-controls')).toBe('panel-routen');
    expect(el.querySelector('[role="tabpanel"]')?.id).toBe('panel-routen');
  });

  it('Klick auf einen Reiter schreibt ihn in die Adresse (Verlauf, teilbar)', () => {
    open(null);
    const nav = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    (Array.from(el.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find(b => b.textContent!.includes('Anreise')))!.click();
    expect(nav).toHaveBeenCalledWith([], jasmine.objectContaining({ queryParams: { tab: 'anreise' }, queryParamsHandling: 'merge' }));
  });

  it('„Übersicht“ entfernt den Parameter wieder', () => {
    open('sessions');
    const nav = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    (Array.from(el.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find(b => b.textContent!.includes('Übersicht')))!.click();
    expect(nav).toHaveBeenCalledWith([], jasmine.objectContaining({ queryParams: { tab: null } }));
  });

  it('Pfeil rechts wechselt zum nächsten Reiter', () => {
    open(null);
    const nav = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    el.querySelector('[role="tablist"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(nav).toHaveBeenCalledWith([], jasmine.objectContaining({ queryParams: { tab: 'routen' } }));
  });

  it('reagiert auf eine neue Adresse (Zurück-Taste)', () => {
    open('sessions');
    query.next(convertToParamMap({}));
    fixture.detectChanges();
    expect(selected()).toEqual(['Übersicht']);
  });

  it('Link in der Übersicht führt zum Reiter „Routen“', () => {
    open(null);
    const link = el.querySelector('.sector-summary a');
    expect(link?.getAttribute('href')).toContain('tab=routen');
  });
});

