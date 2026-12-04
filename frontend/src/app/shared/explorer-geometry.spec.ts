import { autoArea, boundingBox, cameraFor, gradeRange, hoverCamera, project, sectorArea, NO_ZOOM } from './explorer-geometry';

describe('explorer-geometry (#370)', () => {
  it('teilt ohne eingezeichnete Flächen von links nach rechts auf', () => {
    const left = boundingBox(autoArea(0, 3));
    const right = boundingBox(autoArea(2, 3));
    expect(left.x).toBeLessThan(0.05);
    expect(left.x + left.w).toBeLessThan(1 / 3);
    expect(right.x).toBeGreaterThan(2 / 3);
  });

  it('nimmt die eingezeichnete Fläche, sobald sie mindestens 3 Punkte hat', () => {
    const drawn = [[0.1, 0.1], [0.3, 0.1], [0.2, 0.5]];
    expect(sectorArea(drawn, 0, 3)).toEqual([[0.1, 0.1], [0.3, 0.1], [0.2, 0.5]]);
    expect(sectorArea([[0.1, 0.1]], 0, 3)).toEqual(autoArea(0, 3));
    expect(sectorArea(null, 1, 2)).toEqual(autoArea(1, 2));
  });

  it('holt den Sektor in die Mitte und bleibt im Foto', () => {
    const box = { x: 0.4, y: 0.4, w: 0.2, h: 0.2 };
    const cam = cameraFor(box);
    const [cx, cy] = project([0.5, 0.5], cam);
    expect(cx).toBeCloseTo(0.5, 5);
    expect(cy).toBeCloseTo(0.5, 5);
    expect(cam.scale).toBeGreaterThan(3);

    // Ganz am linken Rand: nicht über den Fotorand hinaus verschieben
    const edge = cameraFor({ x: 0, y: 0.2, w: 0.3, h: 0.6 });
    expect(edge.tx).toBe(0);
    expect(project([1, 1], edge)[0]).toBeGreaterThanOrEqual(1);
  });

  it('zoomt nie heraus, auch wenn der Sektor das ganze Foto ist', () => {
    expect(cameraFor({ x: 0, y: 0, w: 1, h: 1 })).toEqual(NO_ZOOM);
  });

  it('lässt beim Drüberfahren die Sektormitte an ihrem Platz', () => {
    const box = { x: 0.6, y: 0.2, w: 0.2, h: 0.4 };
    const [x, y] = project([0.7, 0.4], hoverCamera(box));
    expect(x).toBeCloseTo(0.7, 6);
    expect(y).toBeCloseTo(0.4, 6);
  });

  it('berechnet den Gradbereich in der Benutzerskala', () => {
    const table = [
      { french: '5a', uiaa: '5', american: '5.7' },
      { french: '6a', uiaa: '6+', american: '5.10a' },
      { french: '7a', uiaa: '8-', american: '5.11d' }
    ];
    expect(gradeRange(['7a', '5a', null, '6a'], table, 'french')).toBe('5a – 7a');
    expect(gradeRange(['6+'], table, 'uiaa')).toBe('6+');
    expect(gradeRange(['??'], table, 'french')).toBeNull();
  });
});
