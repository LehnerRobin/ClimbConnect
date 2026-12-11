import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Area } from '../../services/areas.service';

/**
 * Gebietsauswahl mit Tipp-Suche für den Admin-Bereich (#464): Feld antippen, ein paar Buchstaben
 * tippen, Gebiet anklicken (oder Enter für den ersten Treffer). Ersetzt die lange Auswahlliste mit
 * über 50 Gebieten. Außerhalb des Fokus zeigt das Feld den Namen des gewählten Gebiets.
 */
@Component({
  selector: 'app-area-picker',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="picker">
      <input type="search" [(ngModel)]="query" [placeholder]="placeholder" [attr.aria-label]="label"
             role="combobox" [attr.aria-expanded]="open" autocomplete="off"
             (focus)="onFocus()" (blur)="onBlur()"
             (keydown.enter)="pickFirst($event)" (keydown.escape)="open = false">
      @if (open) {
        <ul class="picker-list" role="listbox">
          @for (a of matches; track a.id) {
            <li role="option" [attr.aria-selected]="a.id === selectedId" [class.active]="a.id === selectedId"
                (mousedown)="pick(a)">
              {{ a.name }} @if (a.location) { <small>{{ a.location }}</small> }
            </li>
          } @empty {
            <li class="none">Kein Gebiet gefunden</li>
          }
        </ul>
      }
    </div>
  `,
  styles: [`
    .picker { position: relative; min-width: 220px; flex: 1 1 260px; }
    input {
      width: 100%; box-sizing: border-box; min-height: 48px; padding: 0 16px; border-radius: 14px;
      border: 1.5px solid #D2C7B2; background: var(--cc-paper-card, #fff); font: 600 15px var(--cc-sans, sans-serif);
      color: var(--cc-text, #1F1A14);
    }
    input:focus { outline: none; border-color: #1F1A14; }
    .picker-list {
      position: absolute; z-index: 20; left: 0; right: 0; top: calc(100% + 4px); margin: 0; padding: 6px;
      list-style: none; max-height: 300px; overflow-y: auto; background: #fff;
      border: 1.5px solid #D2C7B2; border-radius: 14px; box-shadow: 0 10px 30px rgba(31, 26, 20, 0.15);
    }
    li { padding: 10px 12px; border-radius: 10px; cursor: pointer; font-size: 15px; font-weight: 600; }
    li:hover, li.active { background: #FBF3E4; }
    li small { display: block; font-weight: 500; font-size: 12.5px; color: #5E554A; }
    li.none { cursor: default; color: #5E554A; font-weight: 500; }
  `]
})
export class AreaPickerComponent implements OnChanges {
  @Input() areas: Area[] = [];
  @Input() selectedId: number | null = null;
  @Input() label = 'Gebiet wählen';
  @Input() placeholder = 'Gebiet tippen oder wählen …';
  /** Gewähltes Gebiet. */
  @Output() picked = new EventEmitter<Area>();

  query = '';
  open = false;

  ngOnChanges(): void {
    if (!this.open) this.query = this.selectedName();
  }

  /** Treffer: Name oder Ort enthält den Suchtext (Groß-/Kleinschreibung egal). */
  get matches(): Area[] {
    const term = this.query.trim().toLowerCase();
    if (!term) return this.areas;
    return this.areas.filter(a =>
      a.name.toLowerCase().includes(term) || (a.location ?? '').toLowerCase().includes(term));
  }

  onFocus(): void {
    this.open = true;
    this.query = '';
  }

  onBlur(): void {
    this.open = false;
    this.query = this.selectedName();
  }

  pick(area: Area): void {
    this.open = false;
    this.query = area.name;
    this.picked.emit(area);
  }

  /** Enter wählt den ersten Treffer. */
  pickFirst(event: Event): void {
    event.preventDefault();
    const first = this.matches[0];
    if (first) this.pick(first);
  }

  private selectedName(): string {
    return this.areas.find(a => a.id === this.selectedId)?.name ?? '';
  }
}
