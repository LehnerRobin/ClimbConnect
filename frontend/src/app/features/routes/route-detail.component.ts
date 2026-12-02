import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AreasService, ClimbingRoute, SafetyReport } from '../../../services/areas.service';
import { FeedbackService } from '../../../services/feedback.service';
import { AuthService } from '../../../services/auth.service';
import { UserService } from '../../../services/user.service';
import { PageBandComponent } from '../../shared/page-band.component';
import { MAX_INPUT_BYTES } from '../../shared/image-prepare';

@Component({
  selector: 'app-route-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PageBandComponent],
  templateUrl: './route-detail.component.html',
  styleUrl: './route-detail.component.css'
})
export class RouteDetailComponent implements OnInit {

  route?: ClimbingRoute;
  communityGrade: string | null = null;
  reports: SafetyReport[] = [];

  loading = true;
  errorMessage = '';

  // Report-Formular
  showReportForm = false;
  reportText = '';
  reportSeverity = 'Low';
  reportPhotoFile: File | null = null;
  reportSending = false;
  reportError = '';

  // Meldung, wenn die Reports nicht geladen werden konnten
  reportsLoadError = '';
  reportSuccess = false;

  gradeScale = 'french';
  currentUserId: number | null = null;

  constructor(
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private areasService: AreasService,
    private authService: AuthService,
    private userService: UserService,
    private feedbackService: FeedbackService
  ) {}

  ngOnInit(): void {
    this.currentUserId = this.authService.getUserId();
    const id = Number(this.activatedRoute.snapshot.paramMap.get('id'));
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

    this.areasService.getRouteReports(id).subscribe({
      next: (r) => { this.reports = r; },
      error: () => { this.reportsLoadError = 'Safety-Reports konnten nicht geladen werden.'; }
    });
  }

  private loadRoute(id: number): void {
    this.areasService.getRouteById(id, this.gradeScale).subscribe({
      next: (r) => {
        this.route = r;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Route konnte nicht geladen werden.';
        this.loading = false;
      }
    });

    this.areasService.getCommunityGrade(id, this.gradeScale).subscribe({
      next: (data) => { this.communityGrade = data.communityGrade; },
      // Der Community-Grad ist nur eine Zusatzinfo; Serverfehler meldet bereits der Toast
      error: () => { this.communityGrade = null; }
    });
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

  severityClass(severity: string): string {
    switch (severity?.toLowerCase()) {
      case 'high':   return 'severity-high';
      case 'medium': return 'severity-medium';
      default:       return 'severity-low';
    }
  }

  // ── Safety Report ───────────────────────────────────────────────────────────

  onReportPhotoSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > MAX_INPUT_BYTES) {
      this.reportError = 'Bild darf maximal 30 MB groß sein.';
      return;
    }
    this.reportPhotoFile = file;
  }

  submitReport(): void {
    if (!this.reportText.trim()) return;
    this.reportSending = true;
    this.reportError = '';
    this.reportSuccess = false;

    const doPost = (photoUrl: string | null) => {
      this.areasService.createReport({
        routeId: this.routeId,
        text: this.reportText.trim(),
        severity: this.reportSeverity,
        photoUrl
      }).subscribe({
        next: (report) => {
          this.reports = [report, ...this.reports];
          this.reportText = '';
          this.reportSeverity = 'Low';
          this.reportPhotoFile = null;
          this.reportSending = false;
          this.reportSuccess = true;
          this.showReportForm = false;
        },
        error: () => {
          this.reportError = 'Report konnte nicht gespeichert werden.';
          this.reportSending = false;
        }
      });
    };

    if (this.reportPhotoFile) {
      this.areasService.uploadImage(this.reportPhotoFile).subscribe({
        next: (res) => doPost(res.url),
        error: () => {
          this.reportError = 'Foto-Upload fehlgeschlagen.';
          this.reportSending = false;
        }
      });
    } else {
      doPost(null);
    }
  }
}
