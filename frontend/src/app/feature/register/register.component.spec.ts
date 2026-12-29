import { ComponentFixture, TestBed } from '@angular/core/testing';

import { testingConfig } from '../../../testing/testing-config';
import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      ...testingConfig,
      declarations: [RegisterComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('refuses a short password and a username of spaces', () => {
    component.form.setValue({ username: '  ', email: 'me@example.com', password: 'short' });
    component.onSubmit();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('ใส่ชื่อผู้ใช้ 1 ถึง 30 ตัวอักษร');
    expect(fixture.nativeElement.textContent).toContain('ใส่รหัสผ่านอย่างน้อย 8 ตัวอักษร');
    expect(component.saving).toBeFalse();
  });
});
