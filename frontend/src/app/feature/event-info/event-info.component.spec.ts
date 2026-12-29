import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';

import { event, ME, user } from '../../../testing/campus-data';
import { testingConfig } from '../../../testing/testing-config';
import { API_BASE_URL } from '../../config/api.config';
import { SessionService } from '../../service/session/session.service';
import { EventInfoComponent } from './event-info.component';

describe('EventInfoComponent', () => {
  let fixture: ComponentFixture<EventInfoComponent>;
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
    await TestBed.configureTestingModule({ ...testingConfig, declarations: [EventInfoComponent] }).compileComponents();
    TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { paramMap: convertToParamMap({ id: 'lake' }) } } });
    spyOnProperty(TestBed.inject(SessionService), 'userObjectId').and.returnValue(ME);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EventInfoComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    http.verify();
  });

  const answer = (path: string, body: object | null) => {
    http.expectOne(`${API_BASE_URL}${path}`).flush(body);
    fixture.detectChanges();
  };

  const load = (members: object[]) => {
    answer('/event/lake', event('lake', 'อ่างห้วยยาง', new Date(2027, 0, 15, 17, 30), 'a'));
    answer('/participant/event/lake', members);
    answer('/event/username/a', { username: 'somchai' });
    answer('/comment/lake', []);
  };

  it('shows the event on the map and lets the user join', () => {
    load([user('b')]);
    expect(texts('.when')).toEqual(['ศุกร์ 15 ม.ค. 2570 17:30 น.']);
    expect(texts('.pin')).toEqual(['อ่างห้วยยาง ศ 17:30']);

    click('ไปด้วย');
    const request = http.expectOne({ method: 'POST' });
    expect(request.request.body).toEqual(jasmine.objectContaining({ member: ME, eventId: 'lake' }));
    request.flush({});
    fixture.detectChanges();
    // A second click before the members are back must not join again
    click('ไปด้วย');
    http.expectNone({ method: 'POST' });
    answer('/participant/event/lake', [user('b'), user(ME)]);
    expect(texts('app-member-faces')).toEqual(['name b ฉัน ไป']);
  });

  it('asks before leaving', () => {
    load([user(ME)]);
    click('ยกเลิกการเข้าร่วม');
    http.expectNone({ method: 'DELETE' });
    click('ยกเลิกการเข้าร่วม');
    http.expectOne({ method: 'DELETE' }).flush({});
    answer('/participant/event/lake', []);
    expect(texts('.campus-confirm')).toEqual([]);
    expect(texts('.campus-button')).toContain('ไปด้วย');
  });

  it('offers to load the members again when that fails', () => {
    spyOn(console, 'error');
    load([]);
    click('ไปด้วย');
    http.expectOne({ method: 'POST' }).flush({});
    http.expectOne(`${API_BASE_URL}/participant/event/lake`).flush(null, { status: 500, statusText: 'x' });
    fixture.detectChanges();
    expect(texts('.campus-error')).toContain('โหลดรายชื่อคนที่ไปไม่สำเร็จ');
    click('โหลดรายชื่ออีกครั้ง');
    answer('/participant/event/lake', [user(ME)]);
    expect(texts('app-member-faces')).toEqual(['ฉัน ไป']);
  });

  it('says so when the event is gone', () => {
    answer('/event/lake', null);
    expect(texts('h1')).toEqual(['โหลดกิจกรรมไม่สำเร็จ']);
  });
});
