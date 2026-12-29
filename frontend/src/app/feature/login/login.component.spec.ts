import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';

import { testingConfig } from '../../../testing/testing-config';
import { SessionService } from '../../service/session/session.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let http: HttpTestingController;
  let start: jasmine.Spy;
  let navigate: jasmine.Spy;

  const submit = () => {
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('button[type="submit"]')!.click();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ ...testingConfig, declarations: [LoginComponent] }).compileComponents();
    const session = TestBed.inject(SessionService);
    spyOnProperty(session, 'rememberedUsername').and.returnValue('somchai');
    spyOn(session, 'rememberUsername');
    start = spyOn(session, 'start');
    navigate = spyOn(TestBed.inject(Router), 'navigateByUrl');
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('asks for the password, then opens the map', () => {
    submit();
    expect(fixture.nativeElement.textContent).toContain('ใส่รหัสผ่าน');

    fixture.componentInstance.form.controls.password.setValue('test-only');
    submit();
    http.expectOne({ method: 'POST' }).flush({ state: true, token: 't', result: { _id: 'me', userId: 1 } });
    expect(start).toHaveBeenCalledOnceWith({ token: 't', _id: 'me', userId: 1, username: 'somchai' });
    expect(navigate).toHaveBeenCalledOnceWith('/main');
  });

  it('says that the session ended, and goes back to the page the user came from', () => {
    TestBed.inject(ActivatedRoute).snapshot.queryParams = {};
    spyOnProperty(TestBed.inject(ActivatedRoute).snapshot, 'queryParamMap')
      .and.returnValue(convertToParamMap({ next: '/event/info/a', expired: '1' }));
    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('หมดเวลาเข้าใช้งาน');
    fixture.componentInstance.form.controls.password.setValue('test-only');
    submit();
    http.expectOne({ method: 'POST' }).flush({ state: true, token: 't', result: { _id: 'me', userId: 1 } });
    expect(navigate).toHaveBeenCalledOnceWith('/event/info/a');
  });

  it('opens the map when the page the user came from does not exist', async () => {
    spyOnProperty(TestBed.inject(ActivatedRoute).snapshot, 'queryParamMap')
      .and.returnValue(convertToParamMap({ next: '/no-such-page' }));
    navigate.and.callFake(async (url: string) => {
      if (url !== '/main') throw new Error('Cannot match any routes');
      return true;
    });
    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    fixture.componentInstance.form.controls.password.setValue('test-only');
    submit();
    http.expectOne({ method: 'POST' }).flush({ state: true, token: 't', result: { _id: 'me', userId: 1 } });
    await fixture.whenStable();
    expect(navigate.calls.allArgs()).toEqual([['/no-such-page'], ['/main']]);
  });

  for (const next of ['/login', '/login?next=%2Fmain', '/register']) {
    it(`opens the map instead of ${next}`, () => {
      spyOnProperty(TestBed.inject(ActivatedRoute).snapshot, 'queryParamMap').and.returnValue(convertToParamMap({ next }));
      fixture = TestBed.createComponent(LoginComponent);
      fixture.detectChanges();
      fixture.componentInstance.form.controls.password.setValue('test-only');
      submit();
      http.expectOne({ method: 'POST' }).flush({ state: true, token: 't', result: { _id: 'me', userId: 1 } });
      expect(navigate).toHaveBeenCalledOnceWith('/main');
    });
  }

  it('tells a wrong password from an unknown user', () => {
    fixture.componentInstance.form.controls.password.setValue('test-only');
    submit();
    http.expectOne({ method: 'POST' }).flush({ state: false });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('รหัสผ่านไม่ถูกต้อง');

    submit();
    http.expectOne({ method: 'POST' }).flush(null, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('ไม่พบชื่อผู้ใช้นี้');
    expect(start).not.toHaveBeenCalled();
  });
});
