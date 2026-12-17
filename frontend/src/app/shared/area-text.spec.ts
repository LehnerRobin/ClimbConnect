import { AreaTextPipe, splitAreaText } from './area-text';

/** Gebietstexte ohne Import-Notiz, Quelle getrennt (#606). */
describe('splitAreaText', () => {
  it('trennt „Infos nach … (Stand …), Routen folgen.“ ab', () => {
    expect(splitAreaText('4 bis 9 (5–35 m) (UIAA). Region Salzkammergut. Infos nach bergsteigen.com (Stand 12/2026), Routen folgen.'))
      .toEqual({ text: '4 bis 9 (5–35 m) (UIAA). Region Salzkammergut.', source: 'bergsteigen.com', asOf: '12/2026' });
  });

  it('kommt mit mehreren Quellen und ohne „Routen folgen“ zurecht', () => {
    expect(splitAreaText('Plattig. Infos nach oberoesterreich.at, Naturfreunde Linz, theCrag (Stand 12/2026).'))
      .toEqual({ text: 'Plattig.', source: 'oberoesterreich.at, Naturfreunde Linz, theCrag', asOf: '12/2026' });
  });

  it('lässt Klammern im eigentlichen Text in Ruhe', () => {
    expect(splitAreaText('Ehemaliger Steinbruch (Linz). 21 Routen von 3 bis 9- (UIAA).'))
      .toEqual({ text: 'Ehemaliger Steinbruch (Linz). 21 Routen von 3 bis 9- (UIAA).', source: null, asOf: null });
  });

  it('liefert für leere Beschreibungen einen leeren Text', () => {
    expect(splitAreaText(null)).toEqual({ text: '', source: null, asOf: null });
  });
});

describe('AreaTextPipe', () => {
  const pipe = new AreaTextPipe();
  const desc = 'Mittlere Schwierigkeit. Infos nach salzkammergut.at (Stand 12/2026), Routen folgen.';

  it('zeigt standardmäßig nur den Text', () => {
    expect(pipe.transform(desc)).toBe('Mittlere Schwierigkeit.');
  });

  it('zeigt mit „source“ die Quellenzeile – oder nichts, wenn keine da ist', () => {
    expect(pipe.transform(desc, 'source')).toBe('Quelle: salzkammergut.at · Stand 12/2026');
    expect(pipe.transform('Ohne Quelle.', 'source')).toBe('');
  });
});
