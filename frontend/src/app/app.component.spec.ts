import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppRoutingModule, RouterModule],
      declarations: [AppComponent],
    }).compileComponents();
  });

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
