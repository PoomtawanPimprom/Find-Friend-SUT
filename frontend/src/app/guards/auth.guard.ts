import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthenticationService } from '../service/authentication/authentication.service';
import { SessionService } from '../service/session/session.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(
    private authService: AuthenticationService,
    private session: SessionService,
    private router: Router,
  ) { }

  canActivate(): boolean {
    if (this.authService.isLoggedIn()) {
      return true;
    }
    alert("หมดเวลาเข้าใช้งาน กรุณาเข้าสู่ระบบอีกครั้ง");
    this.session.clear();
    this.router.navigate(['/login']);
    return false;
  }
}
