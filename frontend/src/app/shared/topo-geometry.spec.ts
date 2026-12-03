import { clamp01, gradeColor, lineColor, linePath, parsePoints, smooth } from './topo-geometry';

describe('topo-geometry', () => {
  it('glättet nur ab drei Punkten und behält Anfang und Ende', () => {
    expect(smooth([[0, 0], [1, 1]])).toEqual([[0, 0], [1, 1]]);
    const s = smooth([[0.1, 0.9], [0.3, 0.5], [0.2, 0.1]], 4);
    expect(s.length).toBe(9);
    expect(s[0]).toEqual([0.1, 0.9]);
    expect(s[s.length - 1]).toEqual([0.2, 0.1]);
  });

  it('baut einen SVG-Pfad in Pixeln der Zeichenfläche', () => {
    expect(linePath([[0, 0], [0.5, 1]], 1000, 500)).toBe('M0.0 0.0 L500.0 500.0');
    expect(linePath([], 1000, 500)).toBe('');
  });

  it('färbt nach Grad', () => {
    expect(gradeColor('5c')).toBe('#3FA05C');
    expect(gradeColor('6b+')).toBe('#E88C28');
    expect(gradeColor('7a')).toBe('#CD372D');
    expect(gradeColor(null)).toBe('#969696');
  });

  it('färbt Grade in jeder Skala wie den französischen Grad', () => {
    const grades = [
      { french: '5c', uiaa: 'VI', american: '5.9' },
      { french: '6c', uiaa: 'VII+', american: '5.11a' },
      { french: '6c+', uiaa: 'VII+', american: '5.11b' },
      { french: '7a', uiaa: 'VIII-', american: '5.11d' }
    ];
    expect(lineColor('VI', 'uiaa', grades)).toBe('#3FA05C');
    // 5.11a ist ein 6c – orange, obwohl „5.11“ nach schwer klingt
    expect(lineColor('5.11a', 'american', grades)).toBe('#E88C28');
    expect(lineColor('VIII-', 'uiaa', grades)).toBe('#CD372D');
    // Ohne passende Tabelle: französisch trotzdem färben, andere Skalen grau
    expect(lineColor('7a', 'french', [])).toBe('#CD372D');
    expect(lineColor('VIII-', 'uiaa', [])).toBe('#969696');
    expect(lineColor(null, 'french', grades)).toBe('#969696');
  });

  it('begrenzt auf 0–1 und rundet auf 4 Stellen', () => {
    expect(clamp01(-0.2)).toBe(0);
    expect(clamp01(1.3)).toBe(1);
    expect(clamp01(0.123456)).toBe(0.1235);
  });

  it('liest eingefügte Punkte und meldet Fehler verständlich', () => {
    expect(parsePoints('[[0.1,0.9],[0.2,0.1]]').points).toEqual([[0.1, 0.9], [0.2, 0.1]]);
    expect(parsePoints('{"points":[[0.1,0.9],[0.2,0.1]]}').points?.length).toBe(2);
    expect(parsePoints('kaputt').error).toBe('Kein gültiges JSON.');
    expect(parsePoints('[[0.1,0.9]]').error).toContain('2 bis 100');
    expect(parsePoints('[[0.1,1.5],[0.2,0.1]]').error).toContain('zwischen 0 und 1');
  });
});
