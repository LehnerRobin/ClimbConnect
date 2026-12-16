import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

/** Titel der Startseite und aller Seiten ohne eigenen Titel (#506). */
export const START_TITLE = 'ClimbConnect — Klettergebiete, Routen & Sessions in OÖ';

/**
 * Baut den Browser-Tab-Titel im einheitlichen Format „Seitenname · ClimbConnect“ (#506).
 * Detailseiten rufen das nach dem Laden mit dem Namen des Gebiets, der Route usw. auf.
 */
export function pageTitle(name: string): string {
  return `${name} · ClimbConnect`;
}

/**
 * Setzt bei jedem Seitenwechsel den Tab-Titel aus dem `title` der Route (#506).
 * So steht das Format nur an einer Stelle; in `app.routes.ts` reicht z. B. `title: 'Sessions'`.
 * Routen ohne `title` (Startseite) bekommen den langen Starttitel.
 */
@Injectable({ providedIn: 'root' })
export class ClimbConnectTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const name = this.buildTitle(snapshot);
    this.title.setTitle(name ? pageTitle(name) : START_TITLE);
  }
}
