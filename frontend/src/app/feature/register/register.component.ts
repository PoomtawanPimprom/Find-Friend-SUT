import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationService } from '../../service/authentication/authentication.service';
import { AlertState } from '../../shared/alert-state';

@Component({
    selector: 'app-register',
    templateUrl: './register.component.html',
    styleUrl: './register.component.css',
    standalone: false
})
export class RegisterComponent {
  username: string = '';
  email: string = '';
  password: string = '';
  readonly alert = new AlertState();

  constructor(
    private authService: AuthenticationService,
    private router: Router,
  ) { }

  onSubmit(): void {
    this.authService.signUp(this.username, this.email, this.password).subscribe({
      next: (response) => {
        if (response.state) {
          this.alert.flash('สมัครสมาชิกสำเร็จ', () => this.router.navigate(['/login']));
        } else {
          this.alert.flash(response.message);
        }
      },
      error: (errorResponse) => this.alert.flash(
        errorResponse.error.message || 'เกิดข้อผิดพลาดในการสมัครสมาชิก')
    });
  }
}
