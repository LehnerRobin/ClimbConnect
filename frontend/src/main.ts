import { registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { isDevMode } from '@angular/core';
import { registerServiceWorker } from './app/offline/offline.service';

registerLocaleData(localeDe, 'de');

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));

// Offline-Nutzung (#358): nur im fertigen Build, beim Entwickeln würde er alte Dateien liefern
registerServiceWorker(!isDevMode());
