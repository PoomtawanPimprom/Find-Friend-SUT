import { Component, Input } from '@angular/core';
import { FormControl } from '@angular/forms';

/** Password input with a button that shows what was typed. */
@Component({
    selector: 'app-password-field',
    templateUrl: './password-field.component.html',
    styleUrl: './password-field.component.css',
    standalone: false
})
export class PasswordFieldComponent {
  @Input({ required: true }) control!: FormControl<string>;
  @Input() autocomplete: 'current-password' | 'new-password' = 'current-password';
  @Input() error = '';
  isVisible = false;
}
