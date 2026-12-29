import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { testingConfig } from '../../../testing/testing-config';
import { API_BASE_URL } from '../../config/api.config';
import { EventCreateComponent } from './event-create.component';

describe('EventCreateComponent', () => {
  let component: EventCreateComponent;
  let fixture: ComponentFixture<EventCreateComponent>;
  let http: HttpTestingController;

  const page = () => fixture.nativeElement as HTMLElement;
  const errors = () => Array.from(page().querySelectorAll('.campus-error'), e => e.textContent!.trim()).filter(Boolean);
  const submit = () => {
    page().querySelector<HTMLElement>('[type=submit]')!.click();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    jasmine.clock().install().mockDate(new Date(2027, 0, 13, 12));
    await TestBed.configureTestingModule({ ...testingConfig, declarations: [EventCreateComponent] }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EventCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => jasmine.clock().uninstall());

  it('says what is missing instead of saving', () => {
    expect(errors()).toEqual([]);
    submit();
    expect(errors().length).toBe(4);
    http.expectNone({ method: 'POST' });
  });

  it('refuses a time that has passed', () => {
    component.eventForm.patchValue({ name: 'x', description: 'x', place: 'market', date: '2027-01-13', time: '11:59' });
    submit();
    expect(errors()).toEqual(['เวลานี้ผ่านไปแล้ว เลือกเวลาใหม่']);
  });

  it('asks for the name of a place that is not on the map', () => {
    component.eventForm.patchValue({ name: 'x', description: 'x', place: 'other', time: '18:00' });
    submit();
    expect(errors()).toEqual(['พิมพ์ชื่อสถานที่']);
  });

  it('saves the day and the place chosen on the strip and the map', () => {
    component.eventForm.patchValue({ name: ' เตะบอล ', description: 'มาเลย', time: '17:30' });
    page().querySelectorAll<HTMLElement>('.day')[4].click();
    page().querySelectorAll<HTMLElement>('.pin')[1].click();
    fixture.detectChanges();
    submit();

    const { request } = http.expectOne({ method: 'POST', url: `${API_BASE_URL}/event` });
    expect(request.body.name).toBe('เตะบอล');
    expect(request.body.location).toBe('สนามสุรพลากรีฑาสถาน');
    expect(request.body.date_time).toBe(new Date(2027, 0, 15, 17, 30).toISOString());
  });

  it('confirms, then starts an empty form on the same day', () => {
    component.eventForm.patchValue({ name: 'x', description: 'x', place: 'market', date: '2027-01-16', time: '18:00' });
    submit();
    http.expectOne({ method: 'POST', url: `${API_BASE_URL}/event` }).flush({});
    fixture.detectChanges();
    expect(page().querySelector('h1')!.textContent).toBe('ปักหมุดแล้ว');

    component.onAddAnother();
    fixture.detectChanges();
    expect(errors()).toEqual([]);
    expect(component.eventForm.value).toEqual(jasmine.objectContaining({ name: '', place: '', date: '2027-01-16' }));
  });

  for (const name of ['broken.jpg', 'notes.pdf']) it(`takes ${name} out of the form and says what can be chosen`, async () => {
    const input = page().querySelector<HTMLInputElement>('#image')!;
    const files = new DataTransfer();
    files.items.add(new File(['not a picture'], name));
    input.files = files.files;
    input.dispatchEvent(new Event('change'));
    for (let i = 0; i < 100 && !component.imageFailed; i++) await new Promise(resolve => requestAnimationFrame(resolve));
    fixture.detectChanges();
    expect(errors()).toEqual(['เปิดไฟล์นี้ไม่ได้ จึงยังไม่ได้ใส่รูปนี้ ลองเลือกไฟล์ jpg, jpeg, png หรือ gif']);
    expect(input.files!.length).toBe(0);
  });

  it('keeps what was typed when saving fails', () => {
    spyOn(console, 'error');
    component.eventForm.patchValue({ name: 'x', description: 'x', place: 'market', time: '18:00' });
    submit();
    http.expectOne({ method: 'POST', url: `${API_BASE_URL}/event` }).flush(null, { status: 400, statusText: 'x' });
    fixture.detectChanges();
    expect(errors().length).toBe(1);
    expect(component.eventForm.value.name).toBe('x');
  });
});
