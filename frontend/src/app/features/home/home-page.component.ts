import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of, switchMap } from 'rxjs';
import { Area, Appointment, AreasService } from '../../../services/areas.service';
import { AuthService } from '../../../services/auth.service';
import { UserService } from '../../../services/user.service';
import { EveningLightComponent } from './evening-light.component';
import { HomeCommunityComponent } from './home-community.component';
import { areaImage, showAreaFallbackPhoto } from '../../shared/design-utils';
import { DudesComponent } from '../../shared/dudes.component';
import { HomeDashboardComponent } from './home-dashboard.component';
import { popularAreas } from './popular-areas';
import { HomeMapComponent } from './home-map.component';

interface HomeAppointment extends Appointment {
  areaId: number;
  areaName: string;
  areaLocation?: string | null;
}

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, RouterLink, EveningLightComponent, HomeCommunityComponent, DudesComponent, HomeDashboardComponent, HomeMapComponent],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css'
})
export class HomePageComponent implements OnInit {

  private readonly areasService = inject(AreasService);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);

  featuredAreas: Area[] = [];
  /** Alle Gebiete, beliebteste zuerst – für „Dein Überblick“ (#379). */
  popularAreas: Area[] = [];
  upcomingAppointments: HomeAppointment[] = [];

  areaCount = 0;
  routeCount = 0;
  userCount = 0;

  loading = true;
  errorMessage = '';
  appointmentsErrorMessage = '';

  username: string | null = null;

  /** Gemeinsame Bild-Helfer aus design-utils, damit das Template sie aufrufen kann. */
  readonly areaImage = areaImage;
  readonly showAreaFallbackPhoto = showAreaFallbackPhoto;

  ngOnInit(): void {
    this.username = this.authService.getUsername();
    this.loadHomeData();
  }

  get nextAppointment(): HomeAppointment | null {
    return this.upcomingAppointments[0] ?? null;
  }

  /** Das erste Gebiet wird groß als „Titelgeschichte" gezeigt. */
  get leadArea(): Area | null {
    return this.featuredAreas[0] ?? null;
  }

  /** Die restlichen Gebiete stehen versetzt nebeneinander. */
  get otherAreas(): Area[] {
    return this.featuredAreas.slice(1);
  }

  /**
   * Einträge für das Laufband unter dem Hero. Die Liste wird verdoppelt,
   * damit die CSS-Animation nahtlos von vorne beginnen kann.
   */
  get marqueeItems(): string[] {
    const names = this.featuredAreas.map(area => area.name);
    const items = [...names, 'Gemeinsam am Fels'];
    return [...items, ...items, ...items, ...items];
  }

  /** True, wenn die nächste Session in diesem Gebiet stattfindet. */
  isNextSessionArea(area: Area): boolean {
    return !!this.nextAppointment && this.nextAppointment.areaId === area.id;
  }

  isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }

  loadHomeData(): void {
    this.loading = true;
    this.errorMessage = '';
    this.appointmentsErrorMessage = '';

    forkJoin({
      // Ø-Grad in der Skala des Users (#360)
      areas: this.userService.getPreferredScale().pipe(
        switchMap(scale => this.areasService.getAreas(undefined, 'easy', scale)),
        catchError(() => {
          this.errorMessage = 'Gebiete konnten nicht geladen werden.';
          return of([] as Area[]);
        })
      ),
      routeCount: this.areasService.getRouteCount().pipe(
        catchError(() => of(0))
      ),
      users: this.userService.getUsers().pipe(
        catchError(() => of([]))
      )
    }).subscribe(({ areas, routeCount, users }) => {
      this.areaCount = areas.length;
      this.routeCount = routeCount;
      this.userCount = users.length;
      this.popularAreas = this.sortByPopularity(areas);
      // „Beliebte Klettergebiete“: Dörnbach vorerst zuerst, dann nach Aktivität (popular-areas.ts)
      this.featuredAreas = popularAreas(areas, 3);
      this.loadUpcomingAppointments();
    });
  }

  /** Lädt die nächsten 3 Termine mit einer einzigen Anfrage. */
  private loadUpcomingAppointments(): void {
    this.areasService.getUpcomingAppointments(3).subscribe({
      next: appointments => {
        this.upcomingAppointments = appointments.map(appointment => ({
          ...appointment,
          areaId: appointment.areaId ?? 0,
          areaName: appointment.areaName ?? '',
          areaLocation: appointment.areaLocation ?? null
        }));
        this.loading = false;
      },
      error: () => {
        this.appointmentsErrorMessage = 'Termine konnten nicht geladen werden.';
        this.upcomingAppointments = [];
        this.loading = false;
      }
    });
  }

  /** Meiste Besucher heute zuerst, dann Termine heute, dann die neuesten Gebiete. */
  private sortByPopularity(areas: Area[]): Area[] {
    return [...areas]
      .sort((a, b) => {
        const visitorDifference = (b.todayVisitors ?? 0) - (a.todayVisitors ?? 0);
        if (visitorDifference !== 0) {
          return visitorDifference;
        }

        const appointmentDifference = (b.todayAppointments ?? 0) - (a.todayAppointments ?? 0);
        if (appointmentDifference !== 0) {
          return appointmentDifference;
        }

        return (b.createdAtUtc ?? '').localeCompare(a.createdAtUtc ?? '');
      });
  }
}
