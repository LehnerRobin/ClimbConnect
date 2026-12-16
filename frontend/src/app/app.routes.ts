import { Routes } from '@angular/router';

import { HomePageComponent } from './features/home/home-page.component';
import { canActivateAuthRole } from './guards/auth-role.guard';

/**
 * Nur die Startseite wird sofort geladen. Alle anderen Seiten werden mit loadComponent
 * erst beim ersten Aufruf nachgeladen (Lazy Loading). Dadurch landen große Bibliotheken
 * wie Chart.js (Profil) und Leaflet (Karte) nicht mehr im Start-Bundle.
 */
export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },

  { path: 'home', component: HomePageComponent },

  {
    path: 'areas',
    loadComponent: () => import('./features/areas/areas-page.component').then(m => m.AreasPageComponent)
  },

  {
    path: 'climbers',
    loadComponent: () => import('./features/climbers/climbers-page').then(m => m.ClimbersPage)
  },

  {
    path: 'areas/:id/appointments/new',
    loadComponent: () => import('./features/appointments/appointment-form.component').then(m => m.AppointmentFormComponent),
    canActivate: [canActivateAuthRole]
  },

  {
    path: 'areas/:id/appointments/:appointmentId/edit',
    loadComponent: () => import('./features/appointments/appointment-form.component').then(m => m.AppointmentFormComponent),
    canActivate: [canActivateAuthRole]
  },

  {
    // Terminübersicht mit Monatskalender (#230)
    path: 'appointments',
    loadComponent: () => import('./features/appointments/appointments-page.component').then(m => m.AppointmentsPageComponent)
  },

  {
    // „+ Session planen“ direkt von der Sessions-Seite, Gebiet wird im Formular gewählt (#504).
    // Muss VOR appointments/:id stehen, sonst wird „new“ als Session-ID gelesen.
    path: 'appointments/new',
    loadComponent: () => import('./features/appointments/appointment-form.component').then(m => m.AppointmentFormComponent),
    canActivate: [canActivateAuthRole]
  },

  {
    path: 'appointments/:id',
    loadComponent: () => import('./features/appointments/appointment-detail.component').then(m => m.AppointmentDetailComponent)
  },

  {
    path: 'areas/:id',
    loadComponent: () => import('./features/areas/area-detail.component').then(m => m.AreaDetailComponent)
  },

  {
    path: 'routes',
    loadComponent: () => import('./features/routes/routes-page.component').then(m => m.RoutesPageComponent)
  },

  {
    path: 'routes/:id',
    loadComponent: () => import('./features/routes/route-detail.component').then(m => m.RouteDetailComponent)
  },

  {
    path: 'progress/new',
    loadComponent: () => import('./features/progress/progress-form.component').then(m => m.ProgressFormComponent),
    canActivate: [canActivateAuthRole]
  },

  {
    path: 'progress/:id/edit',
    loadComponent: () => import('./features/progress/progress-form.component').then(m => m.ProgressFormComponent),
    canActivate: [canActivateAuthRole]
  },

  {
    path: 'users/:id',
    loadComponent: () => import('./features/users/public-profile.component').then(m => m.PublicProfileComponent)
  },

  {
    path: 'admin',
    loadComponent: () => import('./admin/admin.component').then(m => m.AdminComponent),
    canActivate: [canActivateAuthRole],
    data: { requiredRole: 'admin' }
  },

  {
    path: 'admin/faelle/:id',
    loadComponent: () => import('./admin/moderation/case-detail.component').then(m => m.CaseDetailComponent),
    canActivate: [canActivateAuthRole],
    data: { requiredRole: 'admin' }
  },

  {
    path: 'profile',
    loadComponent: () => import('./user-profile/user-profile.component').then(m => m.UserProfileComponent),
    canActivate: [canActivateAuthRole]
  },

  // Logbuch (#378): Begehungen, Statistik, Pyramide, Projekte – gleiche Komponente, andere Ansicht
  {
    path: 'logbook',
    loadComponent: () => import('./user-profile/user-profile.component').then(m => m.UserProfileComponent),
    canActivate: [canActivateAuthRole],
    data: { view: 'logbook' }
  },

  {
    path: 'forbidden',
    loadComponent: () => import('./forbidden/forbidden.component').then(m => m.ForbiddenComponent)
  },

  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },

  {
    // Link aus der Bestätigungs-Mail (#243)
    path: 'confirm-email',
    loadComponent: () => import('./features/auth/confirm-email/confirm-email.component').then(m => m.ConfirmEmailComponent)
  },
  {
    // „Passwort vergessen“ (#436): Adresse eingeben, Link kommt per Mail
    path: 'passwort-vergessen',
    loadComponent: () => import('./features/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
  },
  {
    // Link aus der Rücksetz-Mail (#436)
    path: 'passwort-neu',
    loadComponent: () => import('./features/auth/reset-password/reset-password.component').then(m => m.ResetPasswordComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent)
  },

  // Rechtliches (#231) – im Footer verlinkt
  {
    path: 'impressum',
    loadComponent: () => import('./features/legal/impressum.component').then(m => m.ImpressumComponent)
  },

  {
    path: 'datenschutz',
    loadComponent: () => import('./features/legal/datenschutz.component').then(m => m.DatenschutzComponent)
  },

  { path: '**', redirectTo: '/home' }
];
