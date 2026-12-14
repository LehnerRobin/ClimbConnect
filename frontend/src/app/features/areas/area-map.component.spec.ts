import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AreaMapComponent } from './area-map.component';

/** Mausrad über der Karte: Seite scrollen statt Karte zoomen (#496). */
describe('AreaMapComponent – Mausrad-Zoom', () => {
  let fixture: ComponentFixture<AreaMapComponent>;
  let component: AreaMapComponent;
  let container: HTMLDivElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AreaMapComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(AreaMapComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    container = fixture.nativeElement.querySelector('.area-map');
  });

  afterEach(() => fixture.destroy());

  /** Hinweis-Element im Template. */
  const hint = (): HTMLElement => fixture.nativeElement.querySelector('.map-wheel-hint');

  it('zoomt beim Start nicht mit dem Mausrad', () => {
    expect(component.wheelZoomActive).toBeFalse();
  });

  it('zoomt nach einem Klick in die Karte mit dem Mausrad', () => {
    container.click();
    expect(component.wheelZoomActive).toBeTrue();
  });

  it('schaltet den Mausrad-Zoom wieder aus, wenn die Maus die Karte verlässt', () => {
    container.click();
    container.dispatchEvent(new MouseEvent('mouseleave'));
    expect(component.wheelZoomActive).toBeFalse();
  });

  it('zeigt beim Scrollen über der Karte kurz den Hinweis und blendet ihn wieder aus', fakeAsync(() => {
    container.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }));
    fixture.detectChanges();
    expect(hint().classList).toContain('visible');

    tick(1500);
    fixture.detectChanges();
    expect(hint().classList).not.toContain('visible');
  }));

  /** Mausrad-Ereignis, das der Browser abbrechen darf (wie ein echtes). */
  const wheel = (): WheelEvent => new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true });

  it('lässt die Seite scrollen, solange die Karte nicht angeklickt ist', () => {
    const event = wheel();
    container.dispatchEvent(event);
    expect(event.defaultPrevented).toBeFalse();
  });

  it('verhindert nach dem Klick, dass die Seite beim Zoomen mitscrollt', () => {
    container.click();
    const event = wheel();
    container.dispatchEvent(event);
    expect(event.defaultPrevented).toBeTrue();
  });

  it('zeigt keinen Hinweis, wenn der Mausrad-Zoom schon aktiv ist', () => {
    container.click();
    container.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }));
    fixture.detectChanges();
    expect(hint().classList).not.toContain('visible');
  });
});
