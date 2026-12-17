import { Component, Input } from '@angular/core';

/**
 * Lade-Symbol für kurze Aktionen (#551, OpenSpec karabiner-ladesymbol): ein kleiner Karabiner,
 * der sich dreht. Er steht im Knopf vor einem kurzen Text wie „Speichert …“, solange die Anfrage läuft.
 *
 * - Farbe: `currentColor` – der Karabiner hat automatisch die Schriftfarbe des Knopfs
 *   (auf einem dunklen Knopf ist er hell).
 * - Größe: 1em – passt zur Schriftgröße des Knopfs.
 * - Screenreader: Das Bild ist versteckt (aria-hidden); stattdessen gibt es eine unsichtbare
 *   Statusmeldung mit {@link label}, die angesagt wird, sobald der Baustein erscheint.
 * - „Weniger Bewegung“ im System: der Karabiner steht still.
 *
 * Für Seiten und Listen, die laden, gibt es stattdessen die Lade-Platzhalter (`app-skeleton`, #507).
 */
@Component({
  selector: 'app-carabiner-spinner',
  standalone: true,
  template: `
    <svg class="carabiner" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">
      <!-- Bügel: D-Form mit Lücke rechts oben für den Schnapper -->
      <path d="M14.5 4.2 A6 6 0 0 0 7 4 C4 5.2 3.4 8.6 4.6 12.6 L6.2 17.6 C7 20.2 9.6 21.4 12 20.6 C14.4 19.8 15.6 17.4 14.8 14.8"
            fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
      <!-- Schnapper (Gate) -->
      <path d="M17.6 6.2 L15.2 14.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
    </svg>
    <span class="sr-only" role="status">{{ label }}</span>
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; vertical-align: -0.125em; margin-right: 0.45em; }
    .carabiner { display: block; animation: cc-carabiner-spin 0.9s linear infinite; }
    @keyframes cc-carabiner-spin { to { transform: rotate(360deg); } }
    /* Weniger Bewegung gewünscht: Karabiner steht still, der Text daneben sagt, was passiert */
    @media (prefers-reduced-motion: reduce) {
      .carabiner { animation: none; }
    }
  `]
})
export class CarabinerSpinnerComponent {
  /** Was gerade passiert – nur für Screenreader, z. B. „wird gespeichert“ oder „Anmeldung läuft“. */
  @Input() label = 'wird gespeichert';
}
