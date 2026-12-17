import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render footer brand', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.app-footer-brand')?.textContent).toContain('ClimbConnect');
  });

  it('zeigt im Footer kein „bald“-Schild mehr, die Einträge bleiben (#501)', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const footer = (fixture.nativeElement as HTMLElement).querySelector('footer.app-footer')!;
    expect(footer.textContent!.toLowerCase()).not.toContain('bald');
    for (const name of ['Gebiet vorschlagen', 'Das Team', 'Instagram', 'Kontakt & Presse']) {
      expect(footer.textContent).toContain(name);
    }
  });
});
