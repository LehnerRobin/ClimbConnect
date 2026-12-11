import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { SectorSunComponent } from './sector-sun.component';
import { AreasService } from '../../../services/areas.service';
import { SectorSun } from '../../shared/sun';

/** Sonnen-Anzeige beim Sektor (#323). */
describe('SectorSunComponent', () => {
  const south: SectorSun = {
    date: '2026-06-21', available: true, orientation: 180, approximate: true,
    today: [{ from: '08:35', to: '17:35' }], summer: [{ from: '08:35', to: '17:35' }], winter: [{ from: '08:00', to: '16:05' }]
  };

  function create(getSectorSun: jasmine.Spy, orientation: number | null) {
    TestBed.configureTestingModule({
      imports: [SectorSunComponent],
      providers: [{ provide: AreasService, useValue: { getSectorSun } }]
    });
    const fixture = TestBed.createComponent(SectorSunComponent);
    fixture.componentRef.setInput('sectorId', 7);
    fixture.componentRef.setInput('orientation', orientation);
    fixture.detectChanges();
    return fixture;
  }

  it('zeigt die Sonnenzeit für heute, Sommer/Winter und den Hinweis', () => {
    const spy = jasmine.createSpy().and.returnValue(of(south));
    const text = (create(spy, 180).nativeElement as HTMLElement).textContent!;
    expect(spy).toHaveBeenCalledWith(7);
    expect(text).toContain('Heute ca. 08:35–17:35');
    expect(text).toContain('Wand schaut nach Süd');
    expect(text).toContain('Winter (21.12.): 08:00–16:05');
    expect(text).toContain('ohne Berge und Bäume');
  });

  it('heute keine Sonne', () => {
    const spy = jasmine.createSpy().and.returnValue(of({ ...south, orientation: 0, today: [] }));
    const text = (create(spy, 0).nativeElement as HTMLElement).textContent!;
    expect(text).toContain('Heute keine Sonne');
  });

  it('ohne Ausrichtung wird nichts abgefragt und nichts angezeigt', () => {
    const spy = jasmine.createSpy();
    const fixture = create(spy, null);
    expect(spy).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent!.trim()).toBe('');
  });

  it('nicht verfügbar (z. B. Gebiet ohne Koordinaten) → nichts anzeigen', () => {
    const spy = jasmine.createSpy().and.returnValue(of({ ...south, available: false, today: [] }));
    expect((create(spy, 180).nativeElement as HTMLElement).textContent!.trim()).toBe('');
  });

  it('Fehler beim Laden → nichts anzeigen', () => {
    const spy = jasmine.createSpy().and.returnValue(throwError(() => new Error('offline')));
    expect((create(spy, 180).nativeElement as HTMLElement).textContent!.trim()).toBe('');
  });
});
