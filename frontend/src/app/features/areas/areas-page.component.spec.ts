import { WeatherService } from '../../../services/weather.service';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AreasPageComponent } from './areas-page.component';
import { Area, AreasService } from '../../../services/areas.service';
import { FavoritesService } from '../../../services/favorites.service';
import { UserService } from '../../../services/user.service';
import { gradeGroupsLabel } from '../../shared/grade-groups';

describe('AreasPageComponent – nächste 7 Tage (#239)', () => {
  let getAreas: jasmine.Spy;

  function create(): AreasPageComponent {
    getAreas = jasmine.createSpy('getAreas').and.returnValue(of([]));
    TestBed.configureTestingModule({
      imports: [AreasPageComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: { getAreas } },
        { provide: UserService, useValue: { getPreferredScale: () => of('uiaa') } },
        { provide: WeatherService, useValue: { getAllAreas: () => of([]) } },
        { provide: FavoritesService, useValue: { ids: signal(new Set<number>()), isFavorite: () => false, toggle: () => {} } }
      ]
    });
    return TestBed.createComponent(AreasPageComponent).componentInstance;
  }

  const area = (nextWeekVisitors?: number): Area => ({ id: 1, name: 'Sandwand', nextWeekVisitors });

  it('beschriftet den Chip mit Einzahl, Mehrzahl und „noch niemand"', () => {
    const page = create();
    expect(page.nextWeekLabel(area(12))).toBe('Nächste 7 Tage: 12 Leute');
    expect(page.nextWeekLabel(area(1))).toBe('Nächste 7 Tage: 1 Person');
    expect(page.nextWeekLabel(area(0))).toBe('Nächste 7 Tage: noch niemand');
    expect(page.nextWeekLabel(area(undefined))).toBe('Nächste 7 Tage: noch niemand');
  });

  it('summiert die Leute der nächsten 7 Tage über alle Gebiete', () => {
    const page = create();
    page.areas = [area(3), area(undefined), { ...area(5), id: 2 }];
    expect(page.totalVisitorsNextWeek).toBe(8);
  });

  it('lädt nach Ø-Schwierigkeit in der Skala des Users und sortiert um (#360)', () => {
    const fixture = create();
    fixture.ngOnInit();
    expect(getAreas).toHaveBeenCalledWith(undefined, 'easy', 'uiaa');
    fixture.changeSort('hard');
    expect(getAreas).toHaveBeenCalledWith(undefined, 'hard', 'uiaa');
  });

  it('beschreibt die Gradbereiche für Screenreader (#360)', () => {
    expect(gradeGroupsLabel([{ group: '5', count: 3 }, { group: '6', count: 12 }])).toBe('5er: 3, 6er: 12');
  });
});

describe('AreasPageComponent – Design aufräumen (#455)', () => {
  it('zeigt nur im Kopf eine Eyebrow, der Ort steht als normale Zeile auf der Karte', () => {
    TestBed.configureTestingModule({
      imports: [AreasPageComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: { getAreas: () => of([{ id: 1, name: 'Sandwand', location: 'Steyr' }]) } },
        { provide: UserService, useValue: { getPreferredScale: () => of('uiaa') } },
        { provide: WeatherService, useValue: { getAllAreas: () => of([]) } },
        { provide: FavoritesService, useValue: { ids: signal(new Set<number>()), isFavorite: () => false, toggle: () => {} } }
      ]
    });
    const fixture = TestBed.createComponent(AreasPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    // Spec design-system „Sparsame Eyebrows“: höchstens eine, und die steht im Kopfbereich
    const eyebrows = el.querySelectorAll('.cc-eyebrow');
    expect(eyebrows.length).toBe(1);
    expect(eyebrows[0].closest('app-page-band')).not.toBeNull();
    expect(el.querySelector('.area-location')?.textContent?.trim()).toBe('Steyr');
  });
});

/** Kompakte Gebietsliste und Berg-Fläche statt Ersatzfoto (#495, OpenSpec gebietsliste-kompakt). */
describe('AreasPageComponent – kompakte Liste (#495)', () => {
  function render(areas: Area[]): HTMLElement {
    TestBed.configureTestingModule({
      imports: [AreasPageComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: { getAreas: () => of(areas) } },
        { provide: UserService, useValue: { getPreferredScale: () => of('french') } },
        { provide: WeatherService, useValue: { getAllAreas: () => of([]) } },
        { provide: FavoritesService, useValue: { ids: signal(new Set<number>()), isFavorite: () => false, toggle: () => {} } }
      ]
    });
    const fixture = TestBed.createComponent(AreasPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const card = (el: HTMLElement, i = 0) => el.querySelectorAll<HTMLElement>('.area-card')[i];

  it('zeigt Ø-Grad und die Summe der Routen aus den Gradbereichen', () => {
    const el = render([{ id: 1, name: 'Sandwand', averageGrade: '6a', gradeGroups: [{ group: '5', count: 3 }, { group: '6', count: 4 }] } as Area]);
    const meta = card(el).querySelector('.area-meta')!.textContent!.replace(/\s+/g, ' ').trim();
    expect(meta).toBe('Ø 6a · 7 Routen');
  });

  it('schreibt „1 Route“ in der Einzahl', () => {
    const el = render([{ id: 1, name: 'Klein', averageGrade: '5c', gradeGroups: [{ group: '5', count: 1 }] } as Area]);
    expect(card(el).querySelector('.area-meta')!.textContent).toContain('1 Route');
    expect(card(el).querySelector('.area-meta')!.textContent).not.toContain('Routen');
  });

  it('zeigt „Routen folgen“ für ein Gebiet ohne Routen (#495, #497)', () => {
    const el = render([{ id: 1, name: 'Neu', gradeGroups: [] } as Area]);
    expect(card(el).querySelector('.area-meta')!.textContent!.trim()).toBe('Routen folgen');
  });

  it('trennt lange Gebietsnamen an Silben statt mitten im Wort (#603)', () => {
    const el = render([{ id: 1, name: 'Alpenvereinsklettergarten Gosau' } as Area]);
    document.body.appendChild(el);
    const style = getComputedStyle(card(el).querySelector('.area-name')!);
    // anywhere würde vor der Silbentrennung an beliebiger Stelle brechen („…klettergart-en“)
    expect(style.overflowWrap).toBe('break-word');
    expect(style.hyphens).toBe('auto');
    // Unsichtbare Trennstellen an Wortteilen, damit auch Browser ohne Wörterbuch richtig trennen
    expect(card(el).querySelector('.area-name a')!.textContent).toBe('Alpenvereins\u00ADkletter\u00ADgarten Gosau');
    el.remove();
  });

  it('zeigt ohne eigenes Foto die Berg-Fläche und kein Bild', () => {
    const el = render([{ id: 1, name: 'Ohne Foto', imageUrl: null } as Area]);
    expect(card(el).querySelector('.area-placeholder')).not.toBeNull();
    expect(card(el).querySelector('img')).toBeNull();
  });

  it('zeigt das eigene Foto, wenn es eins gibt', () => {
    const el = render([{ id: 1, name: 'Mit Foto', imageUrl: '/uploads/sandwand.jpg' } as Area]);
    expect(card(el).querySelector('img')?.getAttribute('src')).toBe('/uploads/sandwand.jpg');
    expect(card(el).querySelector('.area-placeholder')).toBeNull();
  });

  it('ersetzt ein Foto, das nicht lädt, durch die Berg-Fläche', () => {
    TestBed.configureTestingModule({
      imports: [AreasPageComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: { getAreas: () => of([{ id: 1, name: 'Kaputt', imageUrl: '/uploads/fehlt.jpg' } as Area]) } },
        { provide: UserService, useValue: { getPreferredScale: () => of('french') } },
        { provide: WeatherService, useValue: { getAllAreas: () => of([]) } },
        { provide: FavoritesService, useValue: { ids: signal(new Set<number>()), isFavorite: () => false, toggle: () => {} } }
      ]
    });
    const fixture = TestBed.createComponent(AreasPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    el.querySelector('.area-card img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(el.querySelector('.area-card img')).toBeNull();
    expect(el.querySelector('.area-card .area-placeholder')).not.toBeNull();
  });
});
