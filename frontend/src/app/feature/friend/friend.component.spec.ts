import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { answerCampus, answerRelations, ME, user } from '../../../testing/campus-data';
import { testingConfig } from '../../../testing/testing-config';
import { API_BASE_URL } from '../../config/api.config';
import { SessionService } from '../../service/session/session.service';
import { FriendComponent } from './friend.component';

describe('FriendComponent', () => {
  let fixture: ComponentFixture<FriendComponent>;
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
    await TestBed.configureTestingModule({ ...testingConfig, declarations: [FriendComponent] }).compileComponents();
    spyOnProperty(TestBed.inject(SessionService), 'userObjectId').and.returnValue(ME);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FriendComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    http.verify();
  });

  beforeEach(() => {
    answerCampus(http, {
      users: [user('a', { instagram: 'www.instagram.com/a' }), user('b'), user('c'), user('d'), user(ME)],
      friends: [{ userId1: user(ME), userId2: user('a') }],
      requests: [{ userId1: user(ME), userId2: user('b') }],
      sent: [{ userId1: user('c'), userId2: user(ME) }],
    });
    fixture.detectChanges();
  });

  it('lists requests, friends and sent requests, and shows the first person', () => {
    expect(texts('.lists h2')).toEqual(['คำขอเป็นเพื่อน 1', 'เพื่อนของฉัน 1', 'ส่งคำขอแล้ว 1']);
    expect(texts('.profile h2')).toEqual(['name b']);
  });

  it('moves a person to the friends after accepting', () => {
    click('รับเป็นเพื่อน');
    const request = http.expectOne(`${API_BASE_URL}/friend/updateFriendAccepted`);
    expect(request.request.body).toEqual({ userId1: ME, userId2: 'b' });
    request.flush({});
    fixture.detectChanges();
    expect(texts('.lists h2')).toEqual(['คำขอเป็นเพื่อน 0', 'เพื่อนของฉัน 2', 'ส่งคำขอแล้ว 1']);
  });

  it('shows the person of the address, with links that leave the site', async () => {
    await TestBed.inject(Router).navigate([], { queryParams: { person: 'a' } });
    fixture.detectChanges();
    expect(texts('.profile h2')).toEqual(['name a']);
    expect(page().querySelector('.campus-actions a')!.getAttribute('href')).toBe('https://www.instagram.com/a');
  });

  it('asks before ending a friendship', async () => {
    await TestBed.inject(Router).navigate([], { queryParams: { person: 'a' } });
    fixture.detectChanges();
    click('ลบเพื่อน');
    http.expectNone({ method: 'DELETE' });
    click('ลบเพื่อน');
    http.expectOne(`${API_BASE_URL}/friend/deleteFriend/${ME}/a?status=accepted`).flush({});
    fixture.detectChanges();
    expect(texts('.lists h2')[1]).toBe('เพื่อนของฉัน 0');
  });

  it('shows the friendship when the other person accepted before the request was taken back', async () => {
    spyOn(console, 'error');
    await TestBed.inject(Router).navigate([], { queryParams: { person: 'c' } });
    fixture.detectChanges();
    click('ยกเลิกคำขอที่ส่งไป');
    http.expectOne(`${API_BASE_URL}/friend/deleteFriend/${ME}/c?status=pending`)
      .flush({ message: 'not found' }, { status: 404, statusText: 'Not Found' });
    answerRelations(http, {
      friends: [{ userId1: user(ME), userId2: user('a') }, { userId1: user('c'), userId2: user(ME) }],
      requests: [{ userId1: user(ME), userId2: user('b') }],
    });
    fixture.detectChanges();
    expect(texts('.lists h2')).toEqual(['คำขอเป็นเพื่อน 1', 'เพื่อนของฉัน 2']);
    expect(texts('.campus-notice').join()).toContain('เปลี่ยนไปก่อนแล้ว');
  });
});
