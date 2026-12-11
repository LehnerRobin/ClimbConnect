import { TestBed } from '@angular/core/testing';
import { MonthCalendarComponent } from './month-calendar.component';

describe('MonthCalendarComponent', () => {
  function create(): MonthCalendarComponent {
    TestBed.configureTestingModule({ imports: [MonthCalendarComponent] });
    const cal = TestBed.createComponent(MonthCalendarComponent).componentInstance;
    cal.year = 2026;
    cal.month = 11; // Dezember
    cal.ngOnChanges();
    return cal;
  }

  describe('level (Farbstufe)', () => {
    it('stuft nach Anzahl Sessions ein: 0 = nichts, 1, 2, 3 = drei oder mehr (#475)', () => {
      const cal = create();
      cal.stats = {
        '2026-12-01': { people: 3, appointments: 1 },
        '2026-12-02': { people: 9, appointments: 2 },
        '2026-12-03': { people: 2, appointments: 2 },
        '2026-12-04': { people: 5, appointments: 4 },
        '2026-12-05': { people: 0, appointments: 0 }
      };
      expect(cal.level('2026-12-01')).toBe(1);
      expect(cal.level('2026-12-02')).toBe(2);   // viele Leute, aber nur 2 Sessions
      expect(cal.level('2026-12-03')).toBe(2);
      expect(cal.level('2026-12-04')).toBe(3);
      expect(cal.level('2026-12-05')).toBe(0);
      expect(cal.level('2026-12-06')).toBe(0); // kein Eintrag
    });
  });

  describe('Anzeige', () => {
    it('zeigt Monat, Zahlen am Tag und meldet Klicks mit dem Tages-Schlüssel', () => {
      TestBed.configureTestingModule({ imports: [MonthCalendarComponent] });
      const fixture = TestBed.createComponent(MonthCalendarComponent);
      fixture.componentRef.setInput('year', 2026);
      fixture.componentRef.setInput('month', 11);
      fixture.componentRef.setInput('stats', { '2026-12-03': { people: 8, appointments: 3 } });
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('.month-label')?.textContent).toContain('Dezember 2026');

      const day3 = el.querySelector<HTMLButtonElement>('[aria-label^="3. Dezember 2026"]')!;
      expect(day3.textContent).toContain('3 Sessions');
      expect(day3.textContent).toContain('8 Leute');
      expect(day3.classList).toContain('level-3');

      let selected = '';
      fixture.componentInstance.daySelected.subscribe(key => selected = key);
      day3.click();
      expect(selected).toBe('2026-12-03');
    });
    it('rahmt Tage nach Regenrisiko ein und liest das Wetter vor (#352)', () => {
      TestBed.configureTestingModule({ imports: [MonthCalendarComponent] });
      const fixture = TestBed.createComponent(MonthCalendarComponent);
      fixture.componentRef.setInput('year', 2026);
      fixture.componentRef.setInput('month', 11);
      fixture.componentRef.setInput('compact', true);
      fixture.componentRef.setInput('stats', { '2026-12-05': { people: 3, appointments: 1 } });
      fixture.componentRef.setInput('weather', { '2026-12-04': 'dry', '2026-12-05': 'maybe', '2026-12-06': 'rain' });
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      const day = (d: number) => el.querySelector<HTMLButtonElement>(`[aria-label^="${d}. Dezember 2026"]`)!;
      expect(day(4).classList).toContain('rain-dry');
      expect(day(5).classList).toContain('rain-maybe');
      expect(day(6).classList).toContain('rain-rain');
      expect(day(7).className).not.toContain('rain-');
      expect(day(6).getAttribute('aria-label')).toContain('Regentag');
      // Kompakt: nur die Zahl der Sessions, kein "Leute"
      expect(day(5).textContent).not.toContain('Leute');
      expect(day(5).textContent).toContain('1');
      expect(el.querySelector('.legend')?.textContent).toContain('Regen/Frost möglich');
    });
  });

  describe('ariaLabel', () => {
    it('liest Tage des Monats mit Datum und Zahlen vor', () => {
      const cal = create();
      cal.stats = { '2026-12-03': { people: 8, appointments: 2 } };
      expect(cal.ariaLabel({ key: '2026-12-03', day: 3, inMonth: true }))
        .toBe('3. Dezember 2026: 2 Sessions, 8 Leute');
    });

    it('nennt bei Rand-Tagen den richtigen Monat (#296)', () => {
      const cal = create();
      expect(cal.ariaLabel({ key: '2026-11-30', day: 30, inMonth: false }))
        .toBe('30. November 2026: keine Sessions');
    });

    it('verwendet Einzahl bei 1 Person und 1 Session', () => {
      const cal = create();
      cal.stats = { '2026-12-05': { people: 1, appointments: 1 } };
      expect(cal.ariaLabel({ key: '2026-12-05', day: 5, inMonth: true }))
        .toBe('5. Dezember 2026: 1 Session, 1 Person');
    });
  });
});
