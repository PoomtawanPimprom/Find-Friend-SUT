import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthenticationService } from '../../service/authentication/authentication.service';
import { SessionService } from '../../service/session/session.service';

@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrl: './login.component.css',
    standalone: false
})
export class LoginComponent implements OnInit {
  private authService = inject(AuthenticationService);
  private session = inject(SessionService);
  private router = inject(Router);

  readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
    rememberMe: false
  });
  submitted = false;
  saving = false;
  /** Why signing in did not work. */
  error = '';

  ngOnInit(): void {
    const username = this.session.rememberedUsername;
    if (username) this.form.patchValue({ username, rememberMe: true });
  }

  onSubmit(): void {
    this.submitted = true;
    this.error = '';
    if (this.form.invalid || this.saving) return;

    const { username, password, rememberMe } = this.form.getRawValue();
    this.saving = true;
    this.authService.signIn(username, password).subscribe({
      next: (response) => {
        this.saving = false;
        if (!response.state) {
          this.error = 'รหัสผ่านไม่ถูกต้อง';
          return;
        }
        const { _id, userId } = response.result;
        this.session.rememberUsername(rememberMe ? username : null);
        this.session.start({ token: response.token, _id, userId, username });
        this.router.navigate(['/main']);
      },
      error: (error) => {
        this.saving = false;
        this.error = error.status === 404
          ? 'ไม่พบชื่อผู้ใช้นี้ ตรวจตัวสะกดหรือสมัครสมาชิกใหม่'
          : 'เข้าสู่ระบบไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง';
      }
    });
  }
}
