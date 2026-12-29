import { Component, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { CustomValidators } from '../../customs/customValidators';
import { AuthenticationService } from '../../service/authentication/authentication.service';

@Component({
    selector: 'app-register',
    templateUrl: './register.component.html',
    // Same form as the login page
    styleUrl: '../login/login.component.css',
    standalone: false
})
export class RegisterComponent {
  private authService = inject(AuthenticationService);

  readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', [CustomValidators.requiredText, CustomValidators.maxLength(30)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), CustomValidators.maxBytes(72)]]
  });
  submitted = false;
  saving = false;
  done = false;
  /** Why signing up did not work. */
  error = '';

  get passwordError(): string {
    const { password } = this.form.controls;
    if (!this.submitted || password.valid) return '';
    return password.hasError('maxBytes')
      ? 'รหัสผ่านยาวได้ไม่เกิน 72 ตัวอักษร ถ้าเป็นภาษาไทยไม่เกิน 24 ตัวอักษร'
      : 'ใส่รหัสผ่านอย่างน้อย 8 ตัวอักษร';
  }

  onSubmit(): void {
    this.submitted = true;
    this.error = '';
    if (this.form.invalid || this.saving) return;

    const { username, email, password } = this.form.getRawValue();
    this.saving = true;
    this.authService.signUp(username, email, password).subscribe({
      next: (response) => {
        this.saving = false;
        this.done = !!response.state;
        if (!response.state) this.error = response.message;
      },
      error: (response) => {
        this.saving = false;
        this.error = response.error?.message || 'สมัครสมาชิกไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง';
      }
    });
  }
}
