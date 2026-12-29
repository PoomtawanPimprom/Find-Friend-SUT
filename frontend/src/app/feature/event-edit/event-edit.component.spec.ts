import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';

import { testingConfig } from '../../../testing/testing-config';
import { API_BASE_URL } from '../../config/api.config';
import { SessionService } from '../../service/session/session.service';
import { EventEditComponent } from './event-edit.component';

const URL = `${API_BASE_URL}/event/abc`;

describe('EventEditComponent', () => {
  let component: EventEditComponent;
  let fixture: ComponentFixture<EventEditComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    jasmine.clock().install().mockDate(new Date(2027, 0, 13, 12));
    await TestBed.configureTestingModule({
      ...testingConfig,
      providers: [
        ...testingConfig.providers!,
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'abc' }) } } }
      ],
      declarations: [EventEditComponent]
    }).compileComponents();
    spyOnProperty(TestBed.inject(SessionService), 'userObjectId').and.returnValue('me');
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EventEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => jasmine.clock().uninstall());

  const load = (location: string) => {
    http.expectOne(URL).flush({
      _id: 'abc', eventId: '7', name: 'x', description: 'y', image: 'data:image/png;base64,', location,
      date_time: new Date(2027, 0, 20, 9, 5).toISOString(), creator: 'me'
    });
    fixture.detectChanges();
  };
  const savedLocation = () => {
    component.onSubmit();
    return http.expectOne({ method: 'PUT', url: URL }).request.body.location;
  };

  it('fills the form and opens the week of the event', () => {
    load('อ่างห้วยยาง');
    expect(component.eventForm.value).toEqual(jasmine.objectContaining({
      name: 'x', description: 'y', date: '2027-01-20', time: '09:05', place: 'reservoir'
    }));
    expect(component.days[0].key).toBe('2027-01-18');
  });

  it('keeps the wording of the location unless another place is chosen', () => {
    load('ตลาดม่วนใจ๋ มทส. ประตู  4');
    expect(savedLocation()).toBe('ตลาดม่วนใจ๋ มทส. ประตู  4');
  });

  it('replaces the location when another place is chosen', () => {
    load('ตลาดม่วนใจ๋ มทส. ประตู  4');
    component.selectPlace('reservoir');
    expect(savedLocation()).toBe('อ่างห้วยยาง');
  });

  it('keeps a place that is not on the map as text', () => {
    load('หน้าหอพัก');
    expect(component.eventForm.value.place).toBe('other');
    expect(savedLocation()).toBe('หน้าหอพัก');
  });

  it('leaves the fields empty that the event does not have', () => {
    http.expectOne(URL).flush({ _id: 'abc', eventId: '7', name: 'x', creator: 'me' });
    fixture.detectChanges();
    expect(component.state).toBe('ready');
    expect(component.eventForm.value).toEqual(jasmine.objectContaining({
      name: 'x', description: '', date: '', time: '', place: 'other', otherPlace: ''
    }));
  });

  it('does not show a form for an event of someone else', () => {
    http.expectOne(URL).flush({ _id: 'abc', name: 'x', creator: 'someone' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('does not show a form for an event that is gone', () => {
    http.expectOne(URL).flush(null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });
});
