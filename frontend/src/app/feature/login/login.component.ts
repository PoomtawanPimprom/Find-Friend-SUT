import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationService } from '../../service/authentication/authentication.service';
import { SessionService } from '../../service/session/session.service';
import { AlertState } from '../../shared/alert-state';

@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrl: './login.component.css',
    standalone: false
})
export class LoginComponent implements OnInit {
  username: string = '';
  password: string = '';
  rememberMe: boolean = false;
  readonly alert = new AlertState();

  constructor(
    private authService: AuthenticationService,
    private session: SessionService,
    private router: Router,
  ) { }

  ngOnInit(): void {
    const rememberedUsername = this.session.rememberedUsername;
    if (rememberedUsername) {
      this.username = rememberedUsername;
      this.rememberMe = true;
    }
  }

  onSubmit(): void {
    const username = this.username;

    this.authService.signIn(username, this.password).subscribe({
      next: (response) => {
        if (!response.state) {
          this.alert.flash('รหัสผ่านไม่ถูกต้อง');
          return;
        }

        const { _id, userId } = response.result;
        this.session.rememberUsername(this.rememberMe ? this.username : null);
        this.session.start({ token: response.token, _id, userId, username });
        this.alert.flash('เข้าสู่ระบบสำเร็จ', () => this.router.navigate(['main']));
      },
      error: (error) => this.alert.flash(
        error.status === 404 ? 'ไม่พบข้อมูลผู้ใช้งาน' : 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ')
    });
  }
}
