import { Component, ElementRef, EventEmitter, OnDestroy, OnInit, Output, ViewChild, inject } from '@angular/core';
import { Chart, registerables } from 'chart.js';
import { AdminService, AdminStats } from '../../services/admin.service';

Chart.register(...registerables);

/** Reiter, zu denen die Kacheln „offene Arbeit“ springen. */
export type OverviewTarget = 'reports' | 'moderation' | 'feedback' | 'topos';

const MONTH_NAMES = ['Jän', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

/** "2026-12" → "Dez 26" für die Diagramm-Achse. */
export function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  return `${MONTH_NAMES[(month || 1) - 1]} ${String(year).slice(2)}`;
}

/** Anteil in ganzen Prozent; 0 bei Gesamt 0. */
export function percent(part: number, total: number): number {
  return total > 0 ? Math.round(part * 100 / total) : 0;
}

/**
 * Admin-Reiter „Übersicht“ (#327, OpenSpec admin-dashboard): Kennzahl-Kacheln, offene Arbeit
 * mit Sprung zum passenden Reiter, zwei Balkendiagramme über 12 Monate und Top-Listen.
 * Nur Summen – die Antwort enthält keine Personendaten.
 */
@Component({
  selector: 'app-admin-overview',
  standalone: true,
  templateUrl: './admin-overview.component.html',
  styleUrl: './admin-overview.component.css'
})
export class AdminOverviewComponent implements OnInit, OnDestroy {
  private admin = inject(AdminService);

  /** Klick auf eine Kachel „offene Arbeit“ – der Admin-Bereich wechselt den Reiter. */
  @Output() openTab = new EventEmitter<OverviewTarget>();

  stats: AdminStats | null = null;
  loading = true;
  error = '';

  private charts: Chart[] = [];
  private activityCanvas?: ElementRef<HTMLCanvasElement>;
  private sessionCanvas?: ElementRef<HTMLCanvasElement>;

  /** Canvas erscheint erst nach dem Laden (@if) – deshalb Setter statt ngAfterViewInit. */
  @ViewChild('activityChart') set activityRef(ref: ElementRef<HTMLCanvasElement> | undefined) {
    this.activityCanvas = ref;
    this.renderCharts();
  }
  @ViewChild('sessionChart') set sessionRef(ref: ElementRef<HTMLCanvasElement> | undefined) {
    this.sessionCanvas = ref;
    this.renderCharts();
  }

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.destroyCharts();
  }

  /** Kennzahlen laden (auch für „Erneut versuchen“). */
  load(): void {
    this.loading = true;
    this.error = '';
    this.admin.getStats().subscribe({
      next: stats => {
        this.stats = stats;
        this.loading = false;
        this.renderCharts();
      },
      error: () => {
        this.loading = false;
        this.error = 'Die Kennzahlen konnten nicht geladen werden.';
      }
    });
  }

  /** Summe der offenen Arbeit (für die Überschrift „Alles erledigt“). */
  get openWorkTotal(): number {
    const w = this.stats?.openWork;
    return w ? w.pendingReports + w.openModerationCases + w.unreadFeedback : 0;
  }

  /** Anteil der Routen mit eingezeichneter Linie in Prozent. */
  get topoPercent(): number {
    const t = this.stats?.topos;
    return t ? percent(t.routesWithLine, t.routesTotal) : 0;
  }

  /** Summe eines Monatswerts über alle 12 Monate (Untertitel der Diagramme). */
  sum(field: 'newUsers' | 'ascents' | 'sessions' | 'participants'): number {
    return (this.stats?.monthly ?? []).reduce((total, m) => total + m[field], 0);
  }

  /** Zeichnet beide Diagramme neu, sobald Daten und Canvas da sind. */
  private renderCharts(): void {
    if (!this.stats || !this.activityCanvas || !this.sessionCanvas) return;
    this.destroyCharts();
    const labels = this.stats.monthly.map(m => monthLabel(m.month));
    this.charts = [
      this.barChart(this.activityCanvas.nativeElement, labels, [
        { label: 'Begehungen', data: this.stats.monthly.map(m => m.ascents), color: '#A8431B' },
        { label: 'Neue Benutzer', data: this.stats.monthly.map(m => m.newUsers), color: '#E2A44C' }
      ]),
      this.barChart(this.sessionCanvas.nativeElement, labels, [
        { label: 'Sessions', data: this.stats.monthly.map(m => m.sessions), color: '#2F6F6A' },
        { label: 'Teilnahmen', data: this.stats.monthly.map(m => m.participants), color: '#9CC5BE' }
      ])
    ];
  }

  private barChart(canvas: HTMLCanvasElement, labels: string[],
                   series: { label: string; data: number[]; color: string }[]): Chart {
    return new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: series.map(s => ({ label: s.label, data: s.data, backgroundColor: s.color, borderRadius: 4, maxBarThickness: 18 }))
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: { grid: { display: false }, ticks: { font: { family: "'Manrope', sans-serif" } } },
          y: { beginAtZero: true, ticks: { precision: 0, font: { family: "'Manrope', sans-serif" } } }
        },
        plugins: {
          legend: { position: 'bottom', labels: { font: { family: "'Manrope', sans-serif", weight: 600 } } },
          tooltip: { backgroundColor: '#1C1A16', padding: 10, cornerRadius: 8 }
        }
      }
    });
  }

  private destroyCharts(): void {
    this.charts.forEach(c => c.destroy());
    this.charts = [];
  }
}
