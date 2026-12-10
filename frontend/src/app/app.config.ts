import { ApplicationConfig, LOCALE_ID } from '@angular/core';
import { provideRouter, withComponentInputBinding, withNavigationErrorHandler } from '@angular/router';

import {
  provideHttpClient,
  withFetch,
  withInterceptors
} from '@angular/common/http';

import { routes } from './app.routes';
import { handleNavigationError } from './shared/chunk-reload';
import { jwtInterceptor } from './interceptors/jwt.interceptor';
import { errorInterceptor } from './interceptors/error.interceptor';
import { pinnwandMockInterceptor } from './interceptors/pinnwand-mock.interceptor';
import { offlineInterceptor } from './offline/offline.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'de' },

    provideRouter(
      routes,
      withComponentInputBinding(),
      // Nach einem Update fehlende Seiten-Dateien: einmal neu laden statt still nichts tun (#441)
      withNavigationErrorHandler(handleNavigationError)
    ),

    provideHttpClient(
      withFetch(),
      // pinnwandMockInterceptor ist nur aktiv, wenn environment.mockPinnwand = true
      withInterceptors([jwtInterceptor, offlineInterceptor, errorInterceptor, pinnwandMockInterceptor])
    )
  ]
};