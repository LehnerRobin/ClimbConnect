import { softHyphenate } from './design-utils';

/** Trennstellen in langen Gebietsnamen (#603). */
describe('softHyphenate', () => {
  const show = (s: string) => s.replace(/­/g, '·');

  it('setzt in langen Wörtern Trennstellen vor typischen Wortteilen', () => {
    expect(show(softHyphenate('Alpenvereinsklettergarten Gosau'))).toBe('Alpenvereins·kletter·garten Gosau');
    expect(show(softHyphenate('Hochkogelsonnwandmauer'))).toBe('Hoch·kogelsonn·wand·mauer');
  });

  it('lässt kurze Wörter und normale Namen unverändert', () => {
    expect(softHyphenate('Steinbruch Dörnbach')).toBe('Steinbruch Dörnbach');
    expect(softHyphenate('Adlerhorst (Traunstein)')).toBe('Adlerhorst (Traunstein)');
  });

  it('trennt nicht am Wortanfang und kommt mit leeren Werten zurecht', () => {
    expect(show(softHyphenate('Kletterwandgartenanlage'))).toBe('Kletter·wand·gartenanlage');
    expect(softHyphenate(null)).toBe('');
  });
});
