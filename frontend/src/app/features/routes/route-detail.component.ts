import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AreasService, ClimbingRoute } from '../../../services/areas.service';
import { FeedbackService } from '../../../services/feedback.service';
import { AuthService } from '../../../services/auth.service';
import { UserService } from '../../../services/user.service';
import { PageBandComponent } from '../../shared/page-band.component';
import { SafetyReportsComponent } from '../../shared/safety-reports.component';

@Component({
  selector: 'app-route-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PageBandComponent, SafetyReportsComponent],
  templateUrl: './route-detail.component.html',
  styleUrl: './route-detail.component.css'
})
export class RouteDetailComponent implements OnInit {

  route?: ClimbingRoute;
  communityGrade: string | null = null;

  loading = true;
  errorMessage = '';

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
}
