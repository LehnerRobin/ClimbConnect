import { AreaPickerComponent } from './area-picker.component';

describe('AreaPickerComponent (#464)', () => {
  const areas = [
    { id: 1, name: 'Sandwand', location: 'Kirchdorf' },
    { id: 2, name: 'Steinwandklamm', location: 'Gaming' },
    { id: 3, name: 'Dürnsteiner Wand', location: 'Dürnstein' }
  ];

  function create(selectedId: number | null = null): AreaPickerComponent {
    const picker = new AreaPickerComponent();
    picker.areas = areas;
    picker.selectedId = selectedId;
    picker.ngOnChanges();
    return picker;
  }

  it('zeigt außerhalb des Fokus den Namen des gewählten Gebiets', () => {
    expect(create(2).query).toBe('Steinwandklamm');
  });

  it('filtert beim Tippen nach Name und Ort', () => {
    const picker = create();
    picker.onFocus();
    picker.query = 'stein';
    expect(picker.matches.map(a => a.id)).toEqual([2, 3]);
    picker.query = 'gaming';
    expect(picker.matches.map(a => a.id)).toEqual([2]);
  });

  it('wählt mit Enter den ersten Treffer', () => {
    const picker = create();
    let picked: number | undefined;
    picker.picked.subscribe(a => picked = a.id);
    picker.onFocus();
    picker.query = 'sand';

    picker.pickFirst(new Event('keydown'));

    expect(picked).toBe(1);
    expect(picker.open).toBeFalse();
  });

  it('stellt nach dem Verlassen ohne Auswahl den bisherigen Namen wieder her', () => {
    const picker = create(1);
    picker.onFocus();
    picker.query = 'xyz';
    picker.onBlur();
    expect(picker.query).toBe('Sandwand');
  });
});
