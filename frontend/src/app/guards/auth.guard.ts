import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthenticationService } from '../service/authentication/authentication.service';
import { SessionService } from '../service/session/session.service';

/** Sends visitors who are not signed in to the login page, and back to where they were going afterwards. */
@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  private authService = inject(AuthenticationService);
  private session = inject(SessionService);
  private router = inject(Router);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  canActivate(_route: ActivatedRouteSnapshot, { url }: RouterStateSnapshot): boolean | UrlTree {
    if (this.authService.isLoggedIn()) return true;
    // The server does not know who is signed in, so it must not answer with the login page
    if (!this.isBrowser) return false;

    const expired = this.session.token ? { expired: 1 } : {};
    this.session.clear();
    return this.router.createUrlTree(['/login'], { queryParams: { next: url, ...expired } });
  }
}
