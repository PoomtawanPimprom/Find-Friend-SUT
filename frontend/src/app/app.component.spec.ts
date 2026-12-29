import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';

describe('AppComponent', () => {
  beforeEach(async () => {
    // Fading from one page to the next disconnects headless Chrome from Karma. The router does without it when it is missing.
    Object.defineProperty(document, 'startViewTransition', { value: undefined, configurable: true });
    await TestBed.configureTestingModule({
      imports: [AppRoutingModule, RouterModule],
      declarations: [AppComponent],
    }).compileComponents();
  });

  afterEach(() => Reflect.deleteProperty(document, 'startViewTransition'));

  it('should create the app', () => {
    expect(TestBed.createComponent(AppComponent).componentInstance).toBeTruthy();
  });

  it('should show the name of the site and the way in at the first page', async () => {
    const harness = await RouterTestingHarness.create('/');
    const page = harness.routeNativeElement as HTMLElement;
    expect(page.textContent).toContain('หาเพื่อน มทส.');
    expect(page.querySelector('a[href="/login"]')).toBeTruthy();
    expect(page.querySelector('a[href="/register"]')).toBeTruthy();
  });
});
