import { AREA_PLACEHOLDER_PHOTO, areaImage, hasAreaPhoto } from './design-utils';

describe('Gebietsfotos', () => {
  it('nimmt zuerst das hochgeladene Bild', () => {
    expect(areaImage({ name: 'Kampermauer', imageUrl: '/uploads/a.jpg' })).toBe('/uploads/a.jpg');
  });

  it('findet das mitgelieferte Foto über den Namen', () => {
    expect(areaImage({ name: 'Adlerhorst (Traunstein)' })).toContain('gebiet-adlerhorst');
    expect(hasAreaPhoto({ name: 'Steinbruch Dörnbach' })).toBeTrue();
  });

  it('zeigt sonst die neutrale Felsstruktur', () => {
    expect(areaImage({ name: 'Kreuzmauer', imageUrl: null })).toBe(AREA_PLACEHOLDER_PHOTO);
    expect(hasAreaPhoto({ name: 'Kreuzmauer' })).toBeFalse();
  });
});
