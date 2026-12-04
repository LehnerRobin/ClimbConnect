import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { GradeVote } from '../../services/areas.service';

/**
 * Verteilung der Stimmen zum Community-Grad (#357): pro Grad ein Balken, leicht → schwer.
 * Der offizielle Grad der Route ist markiert („offiziell“), der Durchschnitt („Ø“) ebenfalls –
 * so sieht man auf einen Blick, ob die Route eher hart oder soft bewertet ist.
 */
@Component({
  selector: 'app-grade-votes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="votes" aria-label="Stimmen pro Grad">
      @for (d of distribution; track d.grade) {
        <li class="vote" [class.official]="d.grade === officialGrade" [class.average]="d.grade === communityGrade">
          <span class="grade">{{ d.grade }}</span>
          <span class="track"><span class="bar" [style.width.%]="(d.votes / max) * 100"></span></span>
          <span class="count tnum">{{ d.votes }}</span>
          <span class="tags">
            @if (d.grade === officialGrade) { <span class="tag tag-official">offiziell</span> }
            @if (d.grade === communityGrade) { <span class="tag tag-average">Ø</span> }
          </span>
        </li>
      }
    </ol>
    <p class="summary">{{ summary }}</p>
  `,
  styles: [`
    :host { display: grid; gap: 10px; }
    .votes { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
    .vote { display: grid; grid-template-columns: 3.4em 1fr 2em 5.5em; align-items: center; gap: 10px; }
    .grade { font-weight: 800; text-align: right; }
    .track { height: 16px; border-radius: 999px; background: var(--cc-paper-dim); overflow: hidden; }
    .bar { display: block; height: 100%; min-width: 4px; border-radius: 999px; background: var(--cc-soft); }
    .official .bar { background: var(--cc-ink); }
    .average .bar { background: var(--cc-rust); }
    .count { font-weight: 700; color: var(--cc-soft); }
    .tags { display: flex; gap: 4px; }
    .tag { padding: 1px 7px; border-radius: 999px; font-size: 0.72rem; font-weight: 800; white-space: nowrap; }
    .tag-official { background: var(--cc-ink); color: var(--cc-paper); }
    .tag-average { background: var(--cc-rust); color: #fff; }
    .summary { margin: 0; font-size: 0.9rem; color: var(--cc-soft); }
  `]
})
export class GradeVotesComponent {
  /** Stimmen pro Grad, leicht → schwer (so liefert sie das Backend). */
  @Input() distribution: GradeVote[] = [];
  /** Offizieller Grad der Route in derselben Skala. */
  @Input() officialGrade: string | null | undefined = null;
  /** Durchschnitt der Stimmen (Community-Grad). */
  @Input() communityGrade: string | null | undefined = null;

  /** Längster Balken = 100 %. */
  get max(): number {
    return Math.max(1, ...this.distribution.map(d => d.votes));
  }

  get total(): number {
    return this.distribution.reduce((sum, d) => sum + d.votes, 0);
  }

  /** Einschätzung in einem Satz: eher hart, eher soft oder passt. */
  get summary(): string {
    const votes = this.total === 1 ? '1 Stimme' : `${this.total} Stimmen`;
    const ranks = this.distribution.map(d => d.grade);
    const official = this.officialGrade ? ranks.indexOf(this.officialGrade) : -1;
    if (official < 0 || !this.officialGrade) return `${votes}.`;
    const harder = this.distribution.filter((_, i) => i > official).reduce((s, d) => s + d.votes, 0);
    const softer = this.distribution.filter((_, i) => i < official).reduce((s, d) => s + d.votes, 0);
    if (harder > this.total / 2) return `${votes} – die meisten finden die Route schwerer als ${this.officialGrade}.`;
    if (softer > this.total / 2) return `${votes} – die meisten finden die Route leichter als ${this.officialGrade}.`;
    return `${votes} – passt für die meisten zu ${this.officialGrade}.`;
  }
}
