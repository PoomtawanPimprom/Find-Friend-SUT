import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { answerCampus, event, ME, user } from '../../../testing/campus-data';
import { testingConfig } from '../../../testing/testing-config';
import { API_BASE_URL } from '../../config/api.config';
import { SessionService } from '../../service/session/session.service';
import { FriendInfoComponent } from './friend-info.component';

describe('FriendInfoComponent', () => {
  let fixture: ComponentFixture<FriendInfoComponent>;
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
    await TestBed.configureTestingModule({ ...testingConfig, declarations: [FriendInfoComponent] }).compileComponents();
    spyOnProperty(TestBed.inject(SessionService), 'userObjectId').and.returnValue(ME);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FriendInfoComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    http.verify();
  });

  beforeEach(() => {
    answerCampus(http, {
      users: [user('a', { institute: 'สำนักวิชาวิทยาศาสตร์' }), user('b'), user('c'), user(ME)],
      events: [
        event('lake', 'อ่างห้วยยาง', new Date(2027, 0, 15, 17, 30), 'a'),
        event('far', 'ตลาดนอกมอ', new Date(2027, 0, 16, 9), 'b'),
      ],
      joined: [{ member: 'b', eventId: 'lake' }, { member: ME, eventId: 'lake' }]
    });
    fixture.detectChanges();
  });

  it('groups the other people by where they go, and still lists those without plans', () => {
    expect(texts('h2')).toEqual(['อ่างห้วยยาง', 'ที่อื่นใน มทส.', 'คนอื่น ๆ ที่ยังไม่มีนัด']);
    expect(texts('.who b')).toEqual(['name a', 'name b', 'name b', 'name c']);
  });

  it('shows only the people of the chosen day', () => {
    click('เสาร์');
    expect(texts('h2')).toEqual(['ที่อื่นใน มทส.']);
    expect(texts('.who b')).toEqual(['name b']);
  });

  it('filters by institute', () => {
    const select = page().querySelector('select')!;
    select.value = 'สำนักวิชาวิทยาศาสตร์';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(texts('.who b')).toEqual(['name a']);
  });

  it('sends a friend request in the name of the user', () => {
    click('เพิ่มเพื่อน');
    const request = http.expectOne(`${API_BASE_URL}/user/addFriend`);
    expect(request.request.body).toEqual({ userId1: 'a', userId2: ME });
    request.flush({});
    fixture.detectChanges();
    expect(texts('app-friend-button')[0]).toBe('ยกเลิกคำขอที่ส่งไป');
  });

  it('keeps the button when the request could not be sent', () => {
    click('เพิ่มเพื่อน');
    http.expectOne(`${API_BASE_URL}/user/addFriend`).flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(texts('app-friend-button')[0]).toBe('เพิ่มเพื่อนบันทึกไม่สำเร็จ ลองอีกครั้ง');
  });
});
