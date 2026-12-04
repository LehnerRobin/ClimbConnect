import { TestBed } from '@angular/core/testing';
import { GradeVotesComponent } from './grade-votes.component';

describe('GradeVotesComponent (#357)', () => {
  function render(distribution: { grade: string; votes: number }[], official: string, average: string) {
    const fixture = TestBed.createComponent(GradeVotesComponent);
    fixture.componentRef.setInput('distribution', distribution.map((d, i) => ({ ...d, rank: i })));
    fixture.componentRef.setInput('officialGrade', official);
    fixture.componentRef.setInput('communityGrade', average);
    fixture.detectChanges();
    return fixture;
  }

  it('zeichnet pro Grad einen Balken und markiert offiziell und Durchschnitt', () => {
    const fixture = render([{ grade: '6a', votes: 1 }, { grade: '6b', votes: 4 }], '6a', '6b');
    const el: HTMLElement = fixture.nativeElement;
    const bars = el.querySelectorAll<HTMLElement>('.bar');
    expect(bars[0].style.width).toBe('25%');
    expect(bars[1].style.width).toBe('100%');
    expect(el.querySelector('.official .grade')?.textContent).toBe('6a');
    expect(el.querySelector('.average .grade')?.textContent).toBe('6b');
  });

  it('fasst zusammen: schwerer, leichter oder passt', () => {
    expect(render([{ grade: '6a', votes: 1 }, { grade: '6b', votes: 4 }], '6a', '6b').componentInstance.summary)
      .toBe('5 Stimmen – die meisten finden die Route schwerer als 6a.');
    expect(render([{ grade: '5c', votes: 3 }, { grade: '6a', votes: 1 }], '6a', '5c').componentInstance.summary)
      .toBe('4 Stimmen – die meisten finden die Route leichter als 6a.');
    expect(render([{ grade: '6a', votes: 1 }], '6a', '6a').componentInstance.summary)
      .toBe('1 Stimme – passt für die meisten zu 6a.');
  });
});
