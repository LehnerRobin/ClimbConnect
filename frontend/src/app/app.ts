import { OfflineBannerComponent } from './offline/offline-banner.component';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { RouterLink, RouterOutlet } from '@angular/router';
import { MenuComponent } from './menu/menu.component';
import { ToastComponent } from './toast/toast.component';
import { FeedbackDialogComponent } from './shared/feedback-dialog.component';
import { LightboxComponent } from './shared/lightbox';
import { SeilComponent } from './shared/seil.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, MenuComponent, ToastComponent, FeedbackDialogComponent, LightboxComponent, OfflineBannerComponent, SeilComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('demosypui');
  protected readonly currentYear = new Date().getFullYear();
  private auth = inject(AuthService);

  /** Rolle beim Start und beim Zurückkehren in den Tab mit dem Server abgleichen (#442). */
  ngOnInit(): void {
    this.auth.refreshSession();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.auth.refreshSession();
    });
  }
}
