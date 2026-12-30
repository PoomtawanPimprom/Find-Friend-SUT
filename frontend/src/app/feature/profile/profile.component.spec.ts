import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { answerPlans, event, ME, user } from '../../../testing/campus-data';
import { testingConfig } from '../../../testing/testing-config';
import { API_BASE_URL } from '../../config/api.config';
import { SessionService } from '../../service/session/session.service';
import { ProfileComponent } from './profile.component';

describe('ProfileComponent', () => {
  let fixture: ComponentFixture<ProfileComponent>;
  let http: HttpTestingController;

  const page = () => fixture.nativeElement as HTMLElement;
  const texts = (selector: string) =>
    Array.from(page().querySelectorAll(selector), e => e.textContent!.replace(/\s+/g, ' ').trim());
  const click = (text: string) => {
    Array.from(page().querySelectorAll('button')).find(button => button.textContent!.trim().startsWith(text))!.click();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    // Wednesday
    jasmine.clock().install().mockDate(new Date(2027, 0, 13, 12));
    await TestBed.configureTestingModule({ ...testingConfig, declarations: [ProfileComponent] }).compileComponents();
    spyOnProperty(TestBed.inject(SessionService), 'userObjectId').and.returnValue(ME);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    http.verify();
  });

  const fill = (id: string, value: string) => {
    const input = page().querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  let loadingPage: Element | null;

  beforeEach(() => {
    loadingPage = page().querySelector('main.campus-page');
    http.expectOne(`${API_BASE_URL}/user/userData/${ME}`)
      .flush(user(ME, { name: 'ต้น', email: 'ton@example.com', major: '-', image: 'data:,old' }));
    fixture.detectChanges();
  });

  const loadPlans = () => {
    answerPlans(http, {
      users: [user(ME)],
      events: [event('lake', 'อ่างห้วยยาง', new Date(2027, 0, 15, 9)), event('other', 'หน้าหอพัก', new Date(2027, 0, 15, 9))],
      joined: [{ member: ME, eventId: 'lake' }]
    });
    fixture.detectChanges();
  };

  it('shows where the user goes in the preview', () => {
    loadPlans();
    expect(texts('.tag')).toEqual(['ศุกร์ 09:00 อ่างห้วยยาง']);
  });

  it('stays the same page when it has loaded, so that it fades in only once', () => {
    loadPlans();
    expect(loadingPage).not.toBeNull();
    expect(page().querySelector('main')).toBe(loadingPage as HTMLElement);
    expect(loadingPage!.className).toBe('');
  });

  it('can be edited when the plans cannot be loaded', () => {
    spyOn(console, 'error');
    http.expectOne(`${API_BASE_URL}/user`).flush([]);
    http.expectOne(`${API_BASE_URL}/event`).flush([]);
    http.expectOne(`${API_BASE_URL}/participant/joined`).flush(null, { status: 404, statusText: 'x' });
    fixture.detectChanges();
    expect(page().querySelector<HTMLInputElement>('#name')!.value).toBe('ต้น');
    expect(texts('.preview > .campus-hint').length).toBe(1);
  });

  it('shows changes in the preview and saves them with the current picture', () => {
    loadPlans();
    fill('name', 'ต้นกล้า');
    fill('age', '20');
    expect(texts('.name')).toEqual(['ต้นกล้า 20 ปี']);
    click('บันทึกโปรไฟล์');
    const request = http.expectOne(`${API_BASE_URL}/user/${ME}`);
    expect(request.request.body.user).toEqual(jasmine.objectContaining({
      name: 'ต้นกล้า', age: 20, image: 'data:,old', email: 'ton@example.com'
    }));
    request.flush({});
    fixture.detectChanges();
    expect(texts('.result')).toEqual(['บันทึกแล้ว']);
  });

  it('says so when the email address is taken', () => {
    spyOn(console, 'error');
    loadPlans();
    click('บันทึกโปรไฟล์');
    http.expectOne(`${API_BASE_URL}/user/${ME}`).flush(null, { status: 409, statusText: 'x' });
    fixture.detectChanges();
    expect(texts('[role=alert]')).toEqual(['อีเมลนี้มีคนใช้แล้ว เปลี่ยนอีเมลแล้วบันทึกอีกครั้ง']);
  });

  it('says what is wrong instead of saving', () => {
    loadPlans();
    fill('name', 'ชื่อที่ยาวเกินไปมาก');
    fill('age', '1');
    click('บันทึกโปรไฟล์');
    expect(texts('#name-error')).toEqual(['ชื่อเล่นยาวได้ไม่เกิน 10 ตัวอักษร']);
    expect(texts('#age-error')).toEqual(['ใส่อายุเป็นตัวเลข 3 ถึง 100']);
  });
});
