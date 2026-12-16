import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { pageTitle } from '../../title.strategy';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AreasService, ClimbingRoute, GradeVote } from '../../../services/areas.service';
import { ascentText } from '../../shared/ascents';
import { GradeVotesComponent } from '../../shared/grade-votes.component';
import { FeedbackService } from '../../../services/feedback.service';
import { AuthService } from '../../../services/auth.service';
import { UserService } from '../../../services/user.service';
import { PageBandComponent } from '../../shared/page-band.component';
import { SafetyReportsComponent } from '../../shared/safety-reports.component';
import { TopoViewerComponent } from '../../shared/topo-viewer.component';
import { TopoImage, TopoService } from '../../../services/topo.service';
import { Grade, GradeService } from '../../../services/grade.service';

@Component({
  selector: 'app-route-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PageBandComponent, SafetyReportsComponent, TopoViewerComponent, GradeVotesComponent],
  templateUrl: './route-detail.component.html',
  styleUrl: './route-detail.component.css'
})
export class RouteDetailComponent implements OnInit {

  route?: ClimbingRoute;
  communityGrade: string | null = null;
  /** Stimmen pro Grad (#357). */
  gradeVotes: GradeVote[] = [];

  loading = true;
  errorMessage = '';

  gradeScale = 'french';
  currentUserId: number | null = null;

  /** Wandfotos des Sektors (#307); leer, solange die Route nicht eingezeichnet ist. */
  topos: TopoImage[] = [];
  /** Grad-Tabelle für die Linienfarbe. */
  grades: Grade[] = [];
  /** false = nur die Linie dieser Route, true = ganzes Sektor-Topo mit dieser Route hervorgehoben. */
  showWholeSector = false;

  /** Tab-Titel mit Routenname und Grad (#506). */
  private titleService = inject(Title);

  constructor(
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private areasService: AreasService,
    private authService: AuthService,
    private userService: UserService,
    private feedbackService: FeedbackService,
    private topoService: TopoService,
    private gradeService: GradeService
  ) {}

  /** „12× geklettert · zuletzt am 03.11.2026“ bzw. „Noch keine Begehung eingetragen“ (#325). */
  get ascentLine(): string {
    return ascentText(this.route?.ascentCount, this.route?.lastAscentDate);
  }

  private destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.currentUserId = this.authService.getUserId();
    // Auf jede neue ID reagieren – die Seite wird bei Route → andere Route weiterverwendet (#566)
    this.activatedRoute.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => this.openRoute(Number(params.get('id'))));
  }

  /** Lädt eine Route; vorher Daten der vorigen Route zurücksetzen (#566). */
  private openRoute(id: number): void {
    this.route = undefined;
    this.communityGrade = null;
    this.gradeVotes = [];
    this.topos = [];
    this.showWholeSector = false;
    this.loading = true;
    this.errorMessage = '';
    if (!id) {
      this.errorMessage = 'Ungültige Routen-ID.';
      this.loading = false;
      return;
    }

    // Gradskala kommt zentral aus dem UserService (ohne Login: französisch)
    this.userService.getPreferredScale().subscribe(scale => {
      this.gradeScale = scale;
      this.loadRoute(id);
    });
  }

  private loadRoute(id: number): void {
    this.areasService.getRouteById(id, this.gradeScale).subscribe({
      next: (r) => {
        this.route = r;
        this.loading = false;
        // Grad kommt schon in der Skala der Benutzer:in (gradeScale) vom Backend
        this.titleService.setTitle(pageTitle(r.grade ? `${r.name} (${r.grade})` : r.name));
        if (r.topoImageId) this.loadTopos(r.sectorId);
      },
      error: () => {
        this.errorMessage = 'Route konnte nicht geladen werden.';
        this.loading = false;
      }
    });

    this.areasService.getCommunityGrade(id, this.gradeScale).subscribe({
      next: (data) => {
        this.communityGrade = data.communityGrade;
        this.gradeVotes = data.distribution ?? [];
      },
      // Der Community-Grad ist nur eine Zusatzinfo; Serverfehler meldet bereits der Toast
      error: () => { this.communityGrade = null; }
    });
  }

  /**
   * Lädt die Wandfotos des Sektors – nur wenn die Route eingezeichnet ist. Das Topo ist eine
   * Ergänzung: Klappt das Laden nicht, fehlt einfach der Abschnitt.
   */
  private loadTopos(sectorId: number): void {
    this.gradeService.getGrades().subscribe({ next: grades => this.grades = grades, error: () => {} });
    this.topoService.getSectorTopos(sectorId, this.gradeScale).subscribe({
      next: (topos) => this.topos = topos,
      error: () => this.topos = []
    });
  }

  /** Zwischen „nur diese Route“ und „ganzes Sektor-Topo“ umschalten. */
  toggleWholeSector(): void {
    this.showWholeSector = !this.showWholeSector;
  }

  get isLoggedIn(): boolean {
    return this.authService.isAuthenticated();
  }

  get routeId(): number {
    return Number(this.activatedRoute.snapshot.paramMap.get('id'));
  }

  /** Feedback an das Team mit Bezug zu dieser Route (#244, ersetzt die Kommentare). */
  openFeedback(): void {
    this.feedbackService.show({ routeId: this.routeId, label: this.route?.name });
  }
}
