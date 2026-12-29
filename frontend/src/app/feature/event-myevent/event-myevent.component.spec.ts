import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { answerPlans, event, ME, user } from '../../../testing/campus-data';
import { testingConfig } from '../../../testing/testing-config';
import { API_BASE_URL } from '../../config/api.config';
import { SessionService } from '../../service/session/session.service';
import { EventMyeventComponent } from './event-myevent.component';

describe('EventMyeventComponent', () => {
  let fixture: ComponentFixture<EventMyeventComponent>;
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
    await TestBed.configureTestingModule({ ...testingConfig, declarations: [EventMyeventComponent] }).compileComponents();
    spyOnProperty(TestBed.inject(SessionService), 'userObjectId').and.returnValue(ME);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EventMyeventComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    http.verify();
  });

  beforeEach(() => {
    answerPlans(http, {
      users: [user('a'), user(ME)],
      events: [
        event('mine', 'อ่างห้วยยาง', new Date(2027, 0, 15, 9), ME),
        event('joined', 'อ่างห้วยยาง', new Date(2027, 0, 15, 9), 'a'),
        event('other', 'อ่างห้วยยาง', new Date(2027, 0, 15, 9), 'a'),
      ],
      joined: [{ member: 'a', eventId: 'mine' }, { member: ME, eventId: 'joined' }]
    });
    fixture.detectChanges();
  });

  it('deletes an own event only after asking, and says who would miss it', () => {
    expect(texts('h2')).toEqual(['event mine']);
    click('ลบกิจกรรม');
    http.expectNone(`${API_BASE_URL}/event/mine`);
    expect(texts('.campus-confirm p')[0]).toContain('อีก 1 คน');
    click('ลบกิจกรรม');
    http.expectOne({ method: 'DELETE' }).flush({});
    fixture.detectChanges();
    expect(texts('.campus-tabs button')).toEqual(['ฉันชวน 0', 'ฉันไปด้วย 1']);
  });

  it('leaves an event of someone else', () => {
    click('ฉันไปด้วย');
    expect(texts('h2')).toEqual(['event joined']);
    click('ยกเลิกการเข้าร่วม');
    click('ยกเลิกการเข้าร่วม');
    http.expectOne({ method: 'DELETE' }).flush({});
    fixture.detectChanges();
    expect(texts('h2')).toEqual([]);
  });

  it('keeps the event when deleting fails', () => {
    click('ลบกิจกรรม');
    click('ลบกิจกรรม');
    http.expectOne({ method: 'DELETE' }).flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(texts('h2')).toEqual(['event mine']);
    expect(texts('.campus-error')).toEqual(['บันทึกไม่สำเร็จ ลองอีกครั้ง']);
  });
});
