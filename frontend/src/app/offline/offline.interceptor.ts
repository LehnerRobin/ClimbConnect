import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { OFFLINE_HEADER, OfflineService } from './offline.service';

/**
 * Merkt sich bei jeder API-Antwort, ob sie aus dem Offline-Speicher kam (#358).
 * Eine frische Antwort vom Server blendet den Hinweis wieder aus.
 */
export const offlineInterceptor: HttpInterceptorFn = (req, next) => {
  const offline = inject(OfflineService);
  return next(req).pipe(
    tap(event => {
      if (event instanceof HttpResponse) offline.noteResponse(event.headers.get(OFFLINE_HEADER) === '1');
    })
  );
};
