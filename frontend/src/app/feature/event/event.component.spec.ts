import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { answerPlans, event, ME, user } from '../../../testing/campus-data';
import { testingConfig } from '../../../testing/testing-config';
import { SessionService } from '../../service/session/session.service';
import { EventComponent } from './event.component';

describe('EventComponent', () => {
  let fixture: ComponentFixture<EventComponent>;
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
    await TestBed.configureTestingModule({ ...testingConfig, declarations: [EventComponent] }).compileComponents();
    spyOnProperty(TestBed.inject(SessionService), 'userObjectId').and.returnValue(ME);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EventComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    http.verify();
  });

  beforeEach(() => {
    answerPlans(http, {
      users: [user('a')],
      events: [
        event('past', 'อ่างห้วยยาง', new Date(2027, 0, 11, 9)),
        ...Array.from({ length: 12 }, (_, i) => event(`e${i}`, 'หน้าหอพัก', new Date(2027, 0, 15, i))),
      ],
      joined: [{ member: 'a', eventId: 'e0' }]
    });
    fixture.detectChanges();
  });

  it('shows what is still to come, ten at a time', () => {
    expect(texts('.campus-tabs button')).toEqual(['กำลังจะมาถึง 12', 'ผ่านไปแล้ว 1']);
    expect(texts('h2').length).toBe(10);
    expect(texts('app-member-faces')[0]).toBe('name a ไป');
    click('ดูเพิ่มอีก 2');
    expect(texts('h2').length).toBe(12);
  });

  it('shows past events, and finds events by name or location', () => {
    click('ผ่านไปแล้ว');
    expect(texts('h2')).toEqual(['event past']);
    const search = page().querySelector('input')!;
    search.value = 'หอพัก';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(texts('.campus-tabs button')).toEqual(['กำลังจะมาถึง 12', 'ผ่านไปแล้ว 0']);
  });
});
