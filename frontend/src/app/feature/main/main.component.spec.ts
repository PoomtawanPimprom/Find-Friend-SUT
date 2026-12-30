import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { testingConfig } from '../../../testing/testing-config';
import { API_BASE_URL } from '../../config/api.config';
import { SessionService } from '../../service/session/session.service';
import { MainComponent } from './main.component';

const ME = 'me';
const event = (_id: string, location: string, date: Date, creator = 'someone') => ({
  _id, eventId: _id, image: '', name: `event ${_id}`, location, date_time: date.toISOString(), description: '', creator
});

describe('MainComponent', () => {
  let component: MainComponent;
  let fixture: ComponentFixture<MainComponent>;
  let http: HttpTestingController;

  const page = () => fixture.nativeElement as HTMLElement;
  const texts = (selector: string) => Array.from(page().querySelectorAll(selector), e => e.textContent!.trim());
  const click = (selector: string, index = 0) => {
    page().querySelectorAll<HTMLElement>(selector)[index].click();
    fixture.detectChanges();
  };
  const answerMembers = (id: string, members: object[]) => {
    http.expectOne(`${API_BASE_URL}/participant/event/${id}`).flush(members);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    // Wednesday
    jasmine.clock().install().mockDate(new Date(2027, 0, 13, 12));
    await TestBed.configureTestingModule({ ...testingConfig, declarations: [MainComponent] }).compileComponents();
    spyOnProperty(TestBed.inject(SessionService), 'userObjectId').and.returnValue(ME);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MainComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => jasmine.clock().uninstall());

  const load = () => {
    http.expectOne(`${API_BASE_URL}/event`).flush([
      event('fri-1', 'อ่างห้วยยาง', new Date(2027, 0, 15, 17, 30)),
      event('fri-2', 'หน้าหอพัก', new Date(2027, 0, 15, 9)),
      event('mon', 'อ่างห้วยยาง', new Date(2027, 0, 11, 9)),
      event('sun', 'อาคารเรียนรวม 1', new Date(2027, 0, 17, 9), ME),
      event('next', 'อาคารสุรพัฒน์ 2', new Date(2027, 0, 19, 9)),
    ]);
    fixture.detectChanges();
  };

  it('opens on the next day with events, with the pins of the whole week', () => {
    load();
    expect(texts('h3')).toEqual(['event fri-2', 'event fri-1']);
    expect(component.pins.map(pin => [pin.place.id, pin.selected])).toEqual([['reservoir', true], ['lecture-1', false]]);
    expect(component.highlights.length).toBe(1);
  });

  it('shows only the pins of a chosen day, until it is chosen again', () => {
    load();
    click('.day-name', 6);
    expect(component.pins.map(pin => pin.place.id)).toEqual(['lecture-1']);
    click('.day-name', 6);
    expect(component.pins.length).toBe(2);
    expect(texts('h3')).toEqual(['event sun']);
  });

  it('moves the strip the way the calendar goes, and only then', () => {
    load();
    const strip = page().querySelector('.campus-week-days')!;
    click('.day-name', 6);
    expect(strip.className).toBe('campus-week-days');
    click('.campus-week-nav button', 2);
    expect(strip.className).toBe('campus-week-days later');
    click('.campus-week-nav button', 0);
    expect(strip.className).toBe('campus-week-days earlier');
    click('.day-name', 6);
    expect(strip.className).toBe('campus-week-days');
  });

  it('keeps the pins and colours that stay on the map, so that only new ones move', () => {
    load();
    const [reservoir] = Array.from(page().querySelectorAll('.pin'));
    const colour = page().querySelector('ellipse');
    click('.pin');
    expect(page().querySelector('.pin')).toBe(reservoir);
    // Friday was shown before, Monday comes with the other events of the place
    expect(Array.from(page().querySelectorAll('ellipse')).length).toBe(2);
    expect(Array.from(page().querySelectorAll('ellipse'))).toContain(colour!);
  });

  it('lists every event of a place when its pin is chosen', () => {
    load();
    click('.pin');
    expect(texts('h3')).toEqual(['event mon', 'event fri-1']);
    expect(component.highlights.map(({ color }) => color)).toEqual(['#FFD43B', '#6DB8F2']);
    expect(texts('.event.selected b')).toEqual(['09:00', '17:30']);
  });

  it('shows one event when it is chosen in the week', () => {
    load();
    click('.day:last-child .event');
    expect(texts('h3')).toEqual(['event sun']);
    expect(texts('article .campus-button')).toEqual(['จัดการกิจกรรมที่ฉันชวน']);
  });

  it('moves between weeks', () => {
    load();
    component.changeWeek(1);
    fixture.detectChanges();
    expect(texts('h3')).toEqual(['event next']);
    component.showCurrentWeek();
    fixture.detectChanges();
    expect(texts('h3')).toEqual(['event fri-2', 'event fri-1']);
  });

  it('joins and leaves an event', () => {
    load();
    answerMembers('fri-2', [{ _id: 'a', name: 'บอส', image: '' }]);
    expect(texts('.members')[0]).toBe('บอส ไป');

    click('article button');
    const join = http.expectOne({ method: 'POST', url: `${API_BASE_URL}/participant` });
    expect(join.request.body).toEqual({ participantId: 0, member: ME, eventId: 'fri-2', status: 'เข้าร่วม' });
    join.flush({});
    fixture.detectChanges();
    // A second click before the members are back must not join again
    click('article button');
    http.expectNone({ method: 'POST' });
    answerMembers('fri-2', [{ _id: 'a', name: 'บอส', image: '' }, { _id: ME, name: 'ออม', image: '' }]);
    expect(texts('.members')[0]).toBe('บอส ฉัน ไป');

    click('article button');
    http.expectNone({ method: 'DELETE' });
    click('article .danger');
    // Already left in another tab, which is just as good
    http.expectOne({ method: 'DELETE', url: `${API_BASE_URL}/participant?member=${ME}&eventId=fri-2` })
      .flush(null, { status: 404, statusText: 'x' });
    answerMembers('fri-2', []);
    expect(texts('.members')[0]).toBe('ยังไม่มีใครลงชื่อไป');
    expect(texts('.campus-error')).toEqual([]);
  });

  it('offers to load the members again when that fails', () => {
    spyOn(console, 'error');
    load();
    http.expectOne(`${API_BASE_URL}/participant/event/fri-2`).flush(null, { status: 500, statusText: 'x' });
    fixture.detectChanges();
    expect(texts('article .campus-error')).toEqual(['โหลดรายชื่อคนที่ไปไม่สำเร็จ']);
    click('article .campus-link-button');
    answerMembers('fri-2', []);
    expect(texts('article .campus-error')).toEqual([]);
    expect(page().querySelector<HTMLButtonElement>('article button')!.disabled).toBeFalse();
  });

  it('says why joining did not work', () => {
    spyOn(console, 'error');
    load();
    answerMembers('fri-2', []);
    click('article button');
    http.expectOne({ method: 'POST' }).flush(null, { status: 409, statusText: 'x' });
    fixture.detectChanges();
    expect(texts('article .campus-error')).toEqual(['กิจกรรมนี้เริ่มไปแล้ว']);
  });

  it('does not offer to join what has already started', () => {
    load();
    click('.day-name');
    answerMembers('mon', []);
    expect(texts('h3')).toEqual(['event mon']);
    expect(page().querySelector('article button')).toBeNull();
  });

  it('offers to try again when the events cannot be loaded', () => {
    spyOn(console, 'error');
    http.expectOne(`${API_BASE_URL}/event`).flush(null, { status: 500, statusText: 'x' });
    fixture.detectChanges();
    click('.campus-panel .campus-button');
    load();
    expect(texts('h3').length).toBe(2);
  });
});
