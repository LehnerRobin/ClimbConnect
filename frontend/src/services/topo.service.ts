import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import { TopoPoint } from '../app/shared/topo-geometry';

/** Eine eingezeichnete Route auf einem Wandfoto (GET /api/sectors/{id}/topos). */
export interface TopoRoute {
  routeId: number;
  /** Nummer von links nach rechts nach dem Einstieg. */
  number: number;
  name: string;
  grade: string | null;
  communityGrade: string | null;
  points: TopoPoint[];
}

/** Ein Wandfoto eines Sektors mit allen eingezeichneten Routen (#306). */
export interface TopoImage {
  id: number;
  sectorId: number;
  imageUrl: string;
  title: string | null;
  sortOrder: number;
  routes: TopoRoute[];
}

/**
 * Wandfotos (Topos) und Routenlinien. Lesen ist öffentlich, alles andere nur für Admins.
 */
@Injectable({ providedIn: 'root' })
export class TopoService {
  private http = inject(HttpClient);
  private api = environment.apiUrl + '/api';

  /** Alle Wandfotos eines Sektors mit den Linien; Grade in der gewünschten Skala. */
  getSectorTopos(sectorId: number, scale = 'french'): Observable<TopoImage[]> {
    return this.http.get<TopoImage[]>(`${this.api}/sectors/${sectorId}/topos`, { params: { scale } });
  }

  /** Neues Wandfoto anlegen – das Bild muss vorher über /api/upload hochgeladen sein. */
  createTopo(sectorId: number, imageUrl: string, title: string | null): Observable<TopoImage> {
    return this.http.post<TopoImage>(`${this.api}/sectors/${sectorId}/topos`, { imageUrl, title });
  }

  /** Titel und Reihenfolge ändern. */
  updateTopo(id: number, title: string | null, sortOrder: number): Observable<unknown> {
    return this.http.put(`${this.api}/topos/${id}`, { title, sortOrder });
  }

  /** Wandfoto löschen – die Routen bleiben, nur ihre Linien auf diesem Foto verschwinden. */
  deleteTopo(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/topos/${id}`);
  }

  /** Linie einer Route auf einem Wandfoto speichern (ersetzt eine vorhandene Linie). */
  saveLine(routeId: number, topoImageId: number, points: TopoPoint[]): Observable<unknown> {
    return this.http.put(`${this.api}/routes/${routeId}/topo-line`, { topoImageId, points });
  }

  /** Linie einer Route entfernen. */
  deleteLine(routeId: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/routes/${routeId}/topo-line`);
  }
}
