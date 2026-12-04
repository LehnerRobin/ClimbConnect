import { overlapOffsets, pinLook, pinSvg, RISK_COLOR, showAllLabels } from './map-pins';

describe('Karten-Pins (#380)', () => {
  it('verschiebt nur Gebiete mit gleichen Koordinaten seitlich, symmetrisch', () => {
    const out = overlapOffsets([
      { id: 9, lat: 47.9537, lon: 14.45651 },
      { id: 10, lat: 47.9537, lon: 14.45651 },
      { id: 1, lat: 47.91938, lon: 14.42647 }
    ], 30);
    expect(out.get(1)).toBe(0);
    expect(out.get(9)).toBe(-15);
    expect(out.get(10)).toBe(15);
  });

  it('liefert für dieselbe Gruppe immer dieselben Plätze, egal in welcher Reihenfolge', () => {
    const p = [{ id: 2, lat: 1, lon: 1 }, { id: 1, lat: 1, lon: 1 }, { id: 3, lat: 1, lon: 1 }];
    expect([...overlapOffsets(p)].sort()).toEqual([...overlapOffsets([...p].reverse())].sort());
    expect(overlapOffsets(p).get(2)).toBe(0);
  });

  it('Pin-Aussehen: gesperrt schlägt Wetter, Favoriten sind orange', () => {
    expect(pinLook('dry', false, false).dot).toBe(RISK_COLOR.dry);
    expect(pinLook('rain', false, true).body).toBe('#E9A04B');
    expect(pinLook(undefined, false, false).dot).toBe('#F6F2EA');
    const closed = pinLook('dry', true, false);
    expect(closed.closed).toBeTrue();
    expect(pinSvg(closed)).toContain('M9.5 9.5l7 7');
    expect(pinSvg(pinLook('maybe', false, false))).toContain(RISK_COLOR.maybe);
  });

  it('zeigt Namen dauerhaft nur bei wenigen Pins oder genug Zoom (#385)', () => {
    expect(showAllLabels(8, 3)).toBeTrue();
    expect(showAllLabels(8, 25)).toBeFalse();
    expect(showAllLabels(11, 25)).toBeTrue();
  });
});
