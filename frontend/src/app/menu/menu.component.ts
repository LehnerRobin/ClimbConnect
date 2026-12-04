import { Component, HostListener } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { FeedbackService } from '../../services/feedback.service';
import { PendingReportsService } from '../../services/pending-reports.service';

/** Ein Reiter im Hauptmenü (#378). */
export interface MenuTab {
  label: string;
  path: string;
  /** Name des Symbols in der Handy-Leiste. */
  icon: 'home' | 'mountain' | 'calendar' | 'chart' | 'user' | 'login';
  /** Weitere Pfade, bei denen dieser Reiter aktiv ist (z. B. Routensuche gehört zu „Gebiete“). */
  also?: string[];
}

/** Die vier Hauptreiter – am PC oben, am Handy unten (dort kommt noch „Profil“ dazu). */
export const MAIN_TABS: MenuTab[] = [
  { label: 'Start', path: '/home', icon: 'home' },
  { label: 'Gebiete', path: '/areas', icon: 'mountain', also: ['/routes'] },
  { label: 'Sessions', path: '/appointments', icon: 'calendar' },
  { label: 'Logbuch', path: '/logbook', icon: 'chart', also: ['/progress'] }
];

/**
 * Ist ein Reiter für diese URL aktiv? Ein Reiter gilt für seinen Pfad und alles darunter
 * (/areas/5 → „Gebiete“), aber nicht für Pfade, die nur gleich anfangen (/areasX).
 * Gebiets-Termine (/areas/5/appointments/new) gehören zu „Sessions“.
 */
export function isTabActive(tab: MenuTab, url: string): boolean {
  const path = url.split(/[?#]/)[0];
  if (/^\/areas\/\d+\/appointments/.test(path)) return tab.path === '/appointments';
  return [tab.path, ...(tab.also ?? [])].some(p => path === p || path.startsWith(p + '/'));
}

/**
 * Hauptmenü (#378): Start · Gebiete · Sessions · Logbuch · Profil.
 * Am PC eine Glas-Leiste oben mit Avatar-Menü (Profil, Admin, Feedback, Abmelden),
 * am Handy oben nur Logo + Avatar und unten eine feste Leiste mit 5 Symbolen.
 */
@Component({
  selector: 'app-menu',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './menu.component.html',
  styleUrls: ['./menu.component.css']
})
export class MenuComponent {
  readonly mainTabs = MAIN_TABS;

  /** Avatar-Menü offen? */
  userMenuOpen = false;
  /** True auf der Startseite: Dort liegt das Menü als Glas-Leiste über dem großen Foto. */
  isHome = false;
  /** Aktuelle URL – bestimmt, welcher Reiter hervorgehoben ist. */
  url = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    private feedbackService: FeedbackService,
    private pendingReports: PendingReportsService
  ) {
    this.url = this.router.url;
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.url = event.urlAfterRedirects;
        this.isHome = this.isHomeUrl(event.urlAfterRedirects);
        this.userMenuOpen = false;
        // Admins: Zähler der wartenden Reports aktuell halten (#320)
        if (this.isAdmin) this.pendingReports.refresh();
      }
    });
  }

  /** Handy-Leiste: die vier Hauptreiter plus Profil bzw. Anmelden. */
  get mobileTabs(): MenuTab[] {
    const last: MenuTab = this.authenticated
      ? { label: 'Profil', path: '/profile', icon: 'user', also: ['/admin'] }
      : { label: 'Anmelden', path: '/login', icon: 'login', also: ['/register'] };
    return [...MAIN_TABS, last];
  }

  isActive(tab: MenuTab): boolean {
    return isTabActive(tab, this.url);
  }

  get authenticated(): boolean {
    return this.authService.isAuthenticated();
  }

  get isAdmin(): boolean {
    return this.authService.hasRole('admin');
  }

  /** Wartende Safety-Reports – Zähler am Avatar und am Admin-Eintrag (#320). */
  get pendingReportCount(): number {
    return this.isAdmin ? this.pendingReports.count() : 0;
  }

  get username(): string | null {
    return this.authService.getUsername();
  }

  get userId(): number | null {
    return this.authService.getUserId();
  }

  /** Erstes Zeichen des Usernamens für den Avatar. */
  get userInitial(): string {
    return (this.username || '?').charAt(0).toUpperCase();
  }

  toggleUserMenu(event: Event): void {
    event.stopPropagation();
    this.userMenuOpen = !this.userMenuOpen;
  }

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  /** Klick irgendwo anders oder Esc schließt das Avatar-Menü. */
  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  onOutside(): void {
    this.userMenuOpen = false;
  }

  /**
   * Öffnet den Feedback-Dialog. Ist gerade ein Gebiet (/areas/5) oder eine Route (/routes/7)
   * offen, wird der Bezug vorgeschlagen – der User kann ihn im Dialog abwählen.
   */
  openFeedback(): void {
    this.closeUserMenu();
    const path = this.router.url.split(/[?#]/)[0];
    const area  = /^\/areas\/(\d+)$/.exec(path);
    const route = /^\/routes\/(\d+)$/.exec(path);
    this.feedbackService.show({
      areaId:  area  ? Number(area[1])  : undefined,
      routeId: route ? Number(route[1]) : undefined
    });
  }

  /** Prüft, ob eine URL die Startseite ist (Query-Parameter und Anker werden ignoriert). */
  private isHomeUrl(url: string): boolean {
    const path = url.split(/[?#]/)[0];
    return path === '/home' || path === '/';
  }

  logout(): void {
    this.authService.logout();
    this.closeUserMenu();
    this.router.navigate(['/login']);
  }
}
