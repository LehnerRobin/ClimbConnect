import { ApplicationConfig, LOCALE_ID } from '@angular/core';
import { TitleStrategy, provideRouter, withComponentInputBinding, withInMemoryScrolling, withNavigationErrorHandler } from '@angular/router';

import {
  provideHttpClient,
  withFetch,
  withInterceptors
} from '@angular/common/http';

import { routes } from './app.routes';
import { handleNavigationError } from './shared/chunk-reload';
import { jwtInterceptor } from './interceptors/jwt.interceptor';
import { errorInterceptor } from './interceptors/error.interceptor';
import { offlineInterceptor } from './offline/offline.interceptor';
import { ClimbConnectTitleStrategy } from './title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'de' },

    provideRouter(
      routes,
      withComponentInputBinding(),
      // Nach einem Update fehlende Seiten-Dateien: einmal neu laden statt still nichts tun (#441)
      withNavigationErrorHandler(handleNavigationError),
      // Neue Seite beginnt oben, „Zurück“ springt an die alte Stelle (Fels-Look: Seil-Männchen startet oben)
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })
    ),
    // Eigener Tab-Titel pro Seite im Format „Seitenname · ClimbConnect“ (#506)
    { provide: TitleStrategy, useClass: ClimbConnectTitleStrategy },

    provideHttpClient(
      withFetch(),
      withInterceptors([jwtInterceptor, offlineInterceptor, errorInterceptor])
    )
  ]
};