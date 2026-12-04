import { TestBed } from '@angular/core/testing';
import { DudesComponent, dudesLabel, dudesStatus, isFullyBooked, missingDudes, needsDudes } from './dudes.component';

describe('dudesLabel', () => {
  it('zeigt angemeldet / Maximum', () => {
    expect(dudesLabel(2, 4)).toBe('2/4');
  });

  it('zeigt ∞ ohne Maximum (Open End)', () => {
    expect(dudesLabel(2, null)).toBe('2/∞');
    expect(dudesLabel(3, undefined)).toBe('3/∞');
  });

  it('zählt fehlende Teilnehmerzahl als 0', () => {
    expect(dudesLabel(undefined, 4)).toBe('0/4');
  });
});

describe('isFullyBooked', () => {
  it('ist ausgebucht, wenn das Maximum erreicht ist', () => {
    expect(isFullyBooked(4, 4)).toBeTrue();
  });

  it('ist nicht ausgebucht darunter oder ohne Maximum', () => {
    expect(isFullyBooked(3, 4)).toBeFalse();
    expect(isFullyBooked(10, null)).toBeFalse();
  });
});

describe('needsDudes', () => {
  it('braucht Leute, solange das Minimum nicht erreicht ist', () => {
    expect(needsDudes(1, 2)).toBeTrue();
    expect(needsDudes(2, 3)).toBeTrue();
  });

  it('braucht keine Leute mehr ab dem Minimum', () => {
    expect(needsDudes(2, 2)).toBeFalse();
    expect(needsDudes(5, 3)).toBeFalse();
  });

  it('nimmt ohne Minimum den Standard 2', () => {
    expect(needsDudes(1, null)).toBeTrue();
    expect(needsDudes(2, undefined)).toBeFalse();
  });
});

describe('Terminstatus (#355)', () => {
  it('zählt, wie viele Leute noch fehlen', () => {
    expect(missingDudes(1, 4)).toBe(3);
    expect(missingDudes(5, 4)).toBe(0);
    expect(missingDudes(0, null)).toBe(2);
  });

  it('formuliert den Status', () => {
    expect(dudesStatus(3, 4)).toBe('noch 1 fehlt');
    expect(dudesStatus(1, 4)).toBe('noch 3 fehlen');
    expect(dudesStatus(4, 4)).toBe('findet statt');
  });

  function render(count: number, min: number, past = false): string {
    const fixture = TestBed.createComponent(DudesComponent);
    fixture.componentRef.setInput('count', count);
    fixture.componentRef.setInput('min', min);
    fixture.componentRef.setInput('past', past);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  it('zeigt „findet statt“ oder „noch X fehlen“, bei vergangenen Terminen nichts', () => {
    expect(render(1, 3)).toContain('noch 2 fehlen');
    expect(render(3, 3)).toContain('findet statt');
    const past = render(1, 3, true);
    expect(past).not.toContain('fehlen');
    expect(past).not.toContain('findet statt');
  });
});
