import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AreaWeatherComponent } from './area-weather.component';
import { WeatherService } from '../../services/weather.service';

/** Barrierefreiheit: Kontrast und Mindestschriftgröße (#505, OpenSpec barrierefreiheit-kontrast). */

/** Kontrastverhältnis nach WCAG 2.x aus zwei Farben im Format „rgb(r, g, b)“ oder „#rrggbb“. */
function contrast(a: string, b: string): number {
  const rgb = (c: string): number[] => {
    c = c.trim();
    if (c.startsWith('#')) return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    return (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  };
  const lum = (c: number[]) => {
    const [r, g, bl] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [l1, l2] = [lum(rgb(a)), lum(rgb(b))];
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('Text-Farbe --cc-accent-text (#505)', () => {
  // Die drei hellen Papier-Töne der App (Karte, Seite, dunkleres Papier)
  const papers = ['#FFFDF8', '#F6F2EA', '#F1ECE1'];

  it('hat auf allen Papier-Tönen mindestens 4,5 : 1 Kontrast', () => {
    const token = getComputedStyle(document.documentElement).getPropertyValue('--cc-accent-text').trim();
    const probe = document.createElement('span');
    probe.style.color = token;
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();

    expect(token).not.toBe('');
    for (const paper of papers) {
      expect(contrast(color, paper)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('ist die Farbe aller Links', () => {
    const a = document.createElement('a');
    a.href = '#';
    document.body.appendChild(a);
    const linkColor = getComputedStyle(a).color;
    a.remove();
    expect(contrast(linkColor, '#F6F2EA')).toBeGreaterThanOrEqual(4.5);
  });
});

@Component({
  standalone: true,
  imports: [AreaWeatherComponent],
  template: `<div [style.width.px]="width"><app-area-weather [areaId]="1" /></div>`
})
class HostComponent { width = 340; }

describe('Wetter-Kasten: Mindestschrift 12 px (#505)', () => {
  const day = (date: string) => ({
    date, description: 'Regen', weatherCode: 61, tempMin: 2, tempMax: 13,
    precipitationProbability: 23, precipitationSum: 5.4, windSpeedMax: 21
  });
  const forecast = {
    current: { temperature: 2, description: 'Nebel', windSpeed: 7, weatherCode: 45 },
    days: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22'].map(day),
    fetchedAtUtc: '2026-12-16T10:00:00Z'
  };

  function render(width: number): HTMLElement {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: WeatherService, useValue: { getForArea: () => of(forecast) } }]
    });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.width = width;
    fixture.detectChanges();
    document.body.appendChild(fixture.nativeElement);
    return fixture.nativeElement as HTMLElement;
  }

  /** Alle sichtbaren Elemente mit eigenem Text. */
  function texts(root: HTMLElement): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('*')).filter(el =>
      Array.from(el.childNodes).some(n => n.nodeType === Node.TEXT_NODE && n.textContent!.trim().length > 0)
      && el.offsetParent !== null);
  }

  for (const width of [260, 340, 420]) {
    it(`hat bei ${width} px Breite keinen Text unter 12 px und kein überlaufendes Tageskästchen`, () => {
      const root = render(width);
      const sizes = texts(root).map(el => parseFloat(getComputedStyle(el).fontSize));
      expect(sizes.length).toBeGreaterThan(0);
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);

      const overflowing = Array.from(root.querySelectorAll<HTMLElement>('.day'))
        .filter(d => d.scrollWidth > d.clientWidth + 1);
      expect(overflowing.length).toBe(0);
      root.remove();
    });
  }

  it('hat in den farbigen Tageskästchen überall mindestens 4,5 : 1 Kontrast (Lighthouse, „1,6 mm“)', () => {
    const root = render(600);
    const days = Array.from(root.querySelectorAll<HTMLElement>('.day'));
    expect(days.length).toBeGreaterThan(0);
    const low = days.flatMap(day => {
      const bg = getComputedStyle(day).backgroundColor;
      return texts(day).map(el => ({ text: el.textContent!.trim(), ratio: contrast(getComputedStyle(el).color, bg) }));
    }).filter(t => t.ratio < 4.5);
    expect(texts(root).some(el => el.tagName === 'SMALL' && el.textContent!.includes('mm'))).toBeTrue();
    expect(low).toEqual([]);
    root.remove();
  });
});
