import { TestBed } from '@angular/core/testing';
import { RouteBadgesComponent } from './route-badges.component';

/** #317: Warn- und Topo-Symbol in Routenlisten. */
describe('RouteBadgesComponent', () => {
  function render(warningSeverity: string | null, hasTopoLine: boolean): HTMLElement {
    const fixture = TestBed.createComponent(RouteBadgesComponent);
    fixture.componentInstance.warningSeverity = warningSeverity;
    fixture.componentInstance.hasTopoLine = hasTopoLine;
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => TestBed.configureTestingModule({ imports: [RouteBadgesComponent] }));

  it('zeigt nichts ohne Warnung und ohne Linie', () => {
    expect(render(null, false).querySelectorAll('.badge').length).toBe(0);
  });

  it('zeigt die Warnung mit Schweregrad als Alternativtext', () => {
    const warn = render('High', false).querySelector('.warn')!;
    expect(warn.classList).toContain('warn-high');
    expect(warn.getAttribute('aria-label')).toBe('Warnung: hoher Schweregrad');
  });

  it('zeigt das Topo-Symbol, wenn die Route eingezeichnet ist', () => {
    const topo = render(null, true).querySelector('.topo')!;
    expect(topo.getAttribute('aria-label')).toBe('Im Topo eingezeichnet');
  });

  it('zeigt „beliebt“ mit Erklärung für die meistbegangenen Routen (#325)', () => {
    const fixture = TestBed.createComponent(RouteBadgesComponent);
    fixture.componentInstance.popular = true;
    fixture.detectChanges();
    const badge = (fixture.nativeElement as HTMLElement).querySelector('.popular')!;
    expect(badge.textContent).toContain('beliebt');
    expect(badge.getAttribute('aria-label')).toContain('meistbegangenen');
  });
});
