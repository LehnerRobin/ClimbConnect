import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ProgressFormComponent } from './progress-form.component';
import { AreasService } from '../../../services/areas.service';
import { GradeService } from '../../../services/grade.service';
import { UserService } from '../../../services/user.service';

/** Begehung eintragen ohne Route (#600): Hinweis statt Formular, das erst beim Speichern scheitert. */
describe('ProgressFormComponent – ohne Route (#600)', () => {
  function render(params: Record<string, string>, query: Record<string, string>): HTMLElement {
    TestBed.configureTestingModule({
      imports: [ProgressFormComponent],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: { getProgressById: () => of({ routeId: 5, route: { id: 5, name: 'Kante' }, status: 'Rotpunkt' }) } },
        { provide: GradeService, useValue: { getGrades: () => of([]) } },
        { provide: UserService, useValue: { getPreferredScale: () => of('french') } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(params), queryParamMap: convertToParamMap(query) } } }
      ]
    });
    const fixture = TestBed.createComponent(ProgressFormComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const saveButton = (root: HTMLElement) =>
    Array.from(root.querySelectorAll('button')).find(b => b.textContent!.includes('speichern'));

  it('zeigt über das Logbuch (ohne Route) einen Hinweis mit Link zu den Gebieten statt des Formulars', () => {
    const root = render({}, {});
    expect(root.querySelector('app-empty-state')?.textContent).toContain('Begehungen trägst du bei einer Route ein');
    expect(root.querySelector('app-empty-state a')?.getAttribute('href')).toBe('/areas');
    expect(saveButton(root)).toBeUndefined();
    expect(root.querySelector('h1')?.textContent).toContain('Route wählen');
  });

  it('zeigt das Formular, wenn die Route mitkommt (von der Routenseite)', () => {
    const root = render({}, { routeId: '5', routeName: 'Kante' });
    expect(root.querySelector('app-empty-state')).toBeNull();
    expect(saveButton(root)?.textContent).toContain('Begehung speichern');
    expect(root.querySelector('h1')?.textContent).toContain('Kante');
  });

  it('zeigt beim Bearbeiten das Formular (Route kommt aus der gespeicherten Begehung)', () => {
    const root = render({ id: '12' }, {});
    expect(root.querySelector('app-empty-state')).toBeNull();
    expect(saveButton(root)?.textContent).toContain('Änderungen speichern');
  });
});
