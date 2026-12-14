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

  it('lässt am PC das Verschieben mit der Maus an', () => {
    expect(component.dragActive).toBeTrue();
  });

  it('zeigt keinen Hinweis, wenn der Mausrad-Zoom schon aktiv ist', () => {
    container.click();
    container.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }));
    fixture.detectChanges();
    expect(hint().classList).not.toContain('visible');
  });
});

/** Karte am Handy: ein Finger scrollt die Seite, zwei Finger bewegen die Karte (#510). */
describe('AreaMapComponent – Finger am Handy', () => {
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
    // Handy vortäuschen, bevor die Karte in ngAfterViewInit entsteht
    spyOn(component as unknown as { isTouchPrimary(): boolean }, 'isTouchPrimary').and.returnValue(true);
    fixture.detectChanges();
    container = fixture.nativeElement.querySelector('.area-map');
  });

  afterEach(() => fixture.destroy());

  const hint = (): HTMLElement => fixture.nativeElement.querySelector('.map-wheel-hint');

  /** Wisch-Bewegung mit der angegebenen Anzahl Finger. */
  const swipe = (fingers: number): void => {
    const touches = Array.from({ length: fingers }, (_, i) =>
      new Touch({ identifier: i, target: container, clientX: 100 + i * 50, clientY: 100 }));
    container.dispatchEvent(new TouchEvent('touchmove', { touches, bubbles: true, cancelable: true }));
    fixture.detectChanges();
  };

  it('verschiebt die Karte nicht mit einem Finger, zoomt aber mit zwei', () => {
    expect(component.dragActive).toBeFalse();
    expect(component['map']!.touchZoom.enabled()).toBeTrue();
  });

  it('zeigt beim Wischen mit einem Finger den Zwei-Finger-Hinweis', () => {
    swipe(1);
    expect(hint().classList).toContain('visible');
    expect(hint().textContent?.trim()).toBe(AreaMapComponent.HINT_TOUCH);
  });

  it('zeigt beim Bewegen mit zwei Fingern keinen Hinweis', () => {
    swipe(2);
    expect(hint().classList).not.toContain('visible');
  });
});
