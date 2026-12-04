import { MAIN_TABS, isTabActive } from './menu.component';

describe('Hauptmenü (#378)', () => {
  const tab = (label: string) => MAIN_TABS.find(t => t.label === label)!;

  it('hat die vier Hauptreiter in dieser Reihenfolge', () => {
    expect(MAIN_TABS.map(t => t.label)).toEqual(['Start', 'Gebiete', 'Sessions', 'Logbuch']);
  });

  it('„Gebiete“ ist auch bei der Routensuche und Routenseiten aktiv', () => {
    expect(isTabActive(tab('Gebiete'), '/areas')).toBeTrue();
    expect(isTabActive(tab('Gebiete'), '/areas/5#sektoren')).toBeTrue();
    expect(isTabActive(tab('Gebiete'), '/routes?grade=6a')).toBeTrue();
    expect(isTabActive(tab('Gebiete'), '/routes/7')).toBeTrue();
  });

  it('Termine im Gebiet gehören zu „Sessions“', () => {
    expect(isTabActive(tab('Sessions'), '/areas/5/appointments/new')).toBeTrue();
    expect(isTabActive(tab('Gebiete'), '/areas/5/appointments/new')).toBeFalse();
    expect(isTabActive(tab('Sessions'), '/appointments/3')).toBeTrue();
  });

  it('„Logbuch“ gilt auch beim Eintragen einer Begehung', () => {
    expect(isTabActive(tab('Logbuch'), '/logbook')).toBeTrue();
    expect(isTabActive(tab('Logbuch'), '/progress/new?routeId=3')).toBeTrue();
  });

  it('verwechselt keine Pfade, die nur gleich anfangen', () => {
    expect(isTabActive(tab('Start'), '/homepage')).toBeFalse();
    expect(isTabActive(tab('Start'), '/home')).toBeTrue();
  });
});
