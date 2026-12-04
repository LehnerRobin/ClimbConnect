import { Area } from '../../services/areas.service';
import { closureState, closureText } from './area-closure';

/** Gebietssperre (#350). */
describe('area-closure', () => {
  const area = (p: Partial<Area>): Area => ({ id: 1, name: 'Burgfels', ...p });
  const today = '2026-05-10';

  it('erkennt aktive, kommende, abgelaufene und fehlende Sperren', () => {
    expect(closureState(area({ closureReason: 'Vogelschutz', closedFrom: '2026-04-01', closedUntil: '2026-07-31' }), today)).toBe('closed');
    expect(closureState(area({ closureReason: 'Vogelschutz', closedFrom: '2026-06-01' }), today)).toBe('upcoming');
    expect(closureState(area({ closureReason: 'Jagd', closedUntil: '2026-05-09' }), today)).toBeNull();
    expect(closureState(area({ closureReason: 'Jagd', closedUntil: '2026-05-10' }), today)).toBe('closed');
    expect(closureState(area({ closedUntil: '2026-12-31' }), today)).toBeNull();
  });

  it('formuliert den Banner-Text', () => {
    expect(closureText(area({ closureReason: 'Vogelschutz', closedUntil: '2026-07-31' }), today))
      .toBe('Gesperrt bis 31.07.2026 – Vogelschutz');
    expect(closureText(area({ closureReason: 'Steinschlag' }), today)).toBe('Gesperrt bis auf Weiteres – Steinschlag');
    expect(closureText(area({ closureReason: 'Brut', closedFrom: '2026-06-01', closedUntil: '2026-07-31' }), today))
      .toBe('Gesperrt ab 01.06.2026 bis 31.07.2026 – Brut');
  });
});
