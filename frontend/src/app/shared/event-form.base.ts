import { Directive, ElementRef, inject, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { MapPin } from '../components/campus-map/campus-map.component';
import { MapHighlight } from '../components/campus-picture/campus-picture.component';
import { CustomValidators } from '../customs/customValidators';
import { FORBIDDEN_WORDS } from '../customs/forbiddenWords';
import { handleFileChange, UNREADABLE_IMAGE } from '../customs/imageUtils';
import { Event } from '../interfaces/event.model';
import { EventService } from '../service/event/event.service';
import { SessionService } from '../service/session/session.service';
import { CAMPUS_PLACES, findCampusPlace } from './campus-places';
import {
  addDays, buildWeek, parseDateKey, startOfWeek, toDateKey, toTimeLabel, WeekDay, weekLabel, WeekMove, weekMove
} from './week';

/** Value of the `place` control for a place that is not on the map. */
export const OTHER_PLACE = 'other';
export const DESCRIPTION_MAX_LENGTH = 200;
const NAME_MAX_LENGTH = 100;
const LOCATION_MAX_LENGTH = 50;
const EVENTS_PER_DAY = 3;

const ERROR_MESSAGES: Record<string, Record<string, string>> = {
  name: {
    required: 'ใส่ชื่อกิจกรรมก่อน',
    forbiddenWords: 'ชื่อกิจกรรมมีคำหยาบ ลองเปลี่ยนคำ',
    maxLength: `ชื่อกิจกรรมยาวได้ไม่เกิน ${NAME_MAX_LENGTH} ตัวอักษร`
  },
  date: { required: 'เลือกวันนัด' },
  time: { required: 'เลือกเวลานัด' },
  place: { required: 'แตะสถานที่บนแผนที่ หรือเลือกที่อื่น' },
  otherPlace: { required: 'พิมพ์ชื่อสถานที่', maxLength: `ชื่อสถานที่ยาวได้ไม่เกิน ${LOCATION_MAX_LENGTH} ตัวอักษร` },
  description: {
    required: 'เล่าสั้น ๆ ว่าจะทำอะไรกัน',
    forbiddenWords: 'รายละเอียดมีคำหยาบ ลองเปลี่ยนคำ',
    maxLength: `รายละเอียดยาวได้ไม่เกิน ${DESCRIPTION_MAX_LENGTH} ตัวอักษร`
  },
  image: { invalidFileType: 'เลือกไฟล์รูป jpg, jpeg, png หรือ gif' },
};

function toDateTime(date: string, time: string): Date | null {
  const dateTime = new Date(`${date}T${time}`);
  return date && time && !isNaN(dateTime.getTime()) ? dateTime : null;
}

function notInPast(group: AbstractControl): ValidationErrors | null {
  const dateTime = toDateTime(group.value.date, group.value.time);
  return dateTime && dateTime < new Date() ? { pastDate: true } : null;
}

/** Form, week strip, map and saving shared by the "create event" and "edit event" pages. */
@Directive()
export abstract class EventFormBase implements OnInit {
  protected eventService = inject(EventService);
  private host: ElementRef<HTMLElement> = inject(ElementRef);
  protected creator: string = inject(SessionService).userObjectId || '';

  readonly eventForm = inject(FormBuilder).nonNullable.group({
    name: ['', [
      CustomValidators.requiredText,
      CustomValidators.forbiddenWords(FORBIDDEN_WORDS),
      CustomValidators.maxLength(NAME_MAX_LENGTH)
    ]],
    date: ['', Validators.required],
    time: ['', Validators.required],
    place: ['', Validators.required],
    // Only enabled, and so only checked, for OTHER_PLACE
    otherPlace: [{ value: '', disabled: true }, [CustomValidators.requiredText, CustomValidators.maxLength(LOCATION_MAX_LENGTH)]],
    description: ['', [
      CustomValidators.requiredText,
      CustomValidators.forbiddenWords(FORBIDDEN_WORDS),
      CustomValidators.maxLength(DESCRIPTION_MAX_LENGTH)
    ]],
    image: ['', CustomValidators.imageFile]
  }, { validators: notInPast });

  /** Texts that differ between the two pages. */
  abstract readonly texts: { title: string; submit: string; saved: string };
  abstract readonly canAddAnother: boolean;

  readonly places = CAMPUS_PLACES;
  readonly otherPlace = OTHER_PLACE;
  readonly today = toDateKey(new Date());

  state: 'loading' | 'failed' | 'ready' | 'saved' = 'ready';
  submitted = false;
  saving = false;
  saveFailed = false;
  imageBase64 = '';
  imageFailed = false;

  weekLabel = '';
  /** Side that the shown week came from, until something else changes. */
  weekMove: WeekMove = '';
  days: (WeekDay & { events: { id: string; label: string }[]; hiddenCount: number })[] = [];
  selectedDay?: WeekDay;
  pins: MapPin[] = [];
  highlights: MapHighlight[] = [];

  private monday = startOfWeek(new Date());
  private events: Event[] = [];
  /** Location of the event being edited, which may say more than the name of the place on the map. */
  private savedLocation = '';

  abstract onSubmit(): void;

  ngOnInit(): void {
    const { date, place, otherPlace } = this.eventForm.controls;
    date.valueChanges.subscribe(key => {
      const day = parseDateKey(key);
      if (day) this.monday = startOfWeek(day);
    });
    place.valueChanges.subscribe(id => id === OTHER_PLACE ? otherPlace.enable() : otherPlace.disable());
    this.eventForm.valueChanges.subscribe(() => this.refresh());
    this.refresh();
    this.loadEvents();
  }

  get isCurrentWeek(): boolean {
    return toDateKey(this.monday) === toDateKey(startOfWeek(new Date()));
  }

  changeWeek(weeks: number): void {
    this.monday = addDays(this.monday, weeks * 7);
    this.refresh();
  }

  selectDay(day: WeekDay): void {
    this.eventForm.patchValue({ date: day.key });
  }

  selectPlace(id: string): void {
    this.eventForm.patchValue({ place: id });
  }

  /** Back from the "saved" message to the form. */
  onAddAnother(): void {
    this.submitted = false;
    this.state = 'ready';
    this.loadEvents();
  }

  onFileChange(event: any): void {
    this.imageFailed = false;
    handleFileChange(event, base64 => this.imageBase64 = base64, () => {
      this.imageFailed = true;
      // Otherwise the name of the file stays beside the button, as if it was going to be saved
      this.eventForm.controls.image.reset();
    });
  }

  /** Message under a field. Appears once the user has tried to save, or at once for a wrong file. */
  errorOf(field: keyof typeof this.eventForm.controls): string {
    if (!this.submitted && field !== 'image') return '';
    const error = Object.keys(this.eventForm.controls[field].errors ?? {})[0];
    if (error) return ERROR_MESSAGES[field][error];
    if (field === 'image' && this.imageFailed) return UNREADABLE_IMAGE;
    return field === 'time' && this.eventForm.hasError('pastDate') ? 'เวลานี้ผ่านไปแล้ว เลือกเวลาใหม่' : '';
  }

  get charactersLeft(): string {
    const left = DESCRIPTION_MAX_LENGTH - this.eventForm.controls.description.value.length;
    return left >= 0 ? `เหลือ ${left} ตัวอักษร` : `เกินมา ${-left} ตัวอักษร`;
  }

  get location(): string {
    const { place, otherPlace } = this.eventForm.getRawValue();
    if (place === OTHER_PLACE) return otherPlace.trim();
    if (this.savedLocation && findCampusPlace(this.savedLocation)?.id === place) return this.savedLocation;
    return CAMPUS_PLACES.find(({ id }) => id === place)?.name ?? '';
  }

  protected fillForm({ name, location, date_time, description, image }: Event): void {
    const date = new Date(date_time);
    const hasDate = !!date_time && !isNaN(date.getTime());
    const place = findCampusPlace(location);
    this.savedLocation = location;
    this.imageBase64 = image;
    // Events that were not made with this form can miss any field
    this.eventForm.patchValue({
      name: name ?? '',
      description: description ?? '',
      date: hasDate ? toDateKey(date) : '',
      time: hasDate ? toTimeLabel(date) : '',
      place: place?.id ?? OTHER_PLACE,
      otherPlace: place ? '' : location ?? ''
    });
  }

  /** Builds the request body from the form. */
  protected buildEvent(_id: string, eventId: string): Event {
    const { name, date, time, description } = this.eventForm.getRawValue();
    return {
      _id,
      eventId,
      name: name.trim(),
      location: this.location,
      // With the time zone, so that the server's own zone does not matter
      date_time: toDateTime(date, time)?.toISOString() ?? '',
      description: description.trim(),
      image: this.imageBase64,
      creator: this.creator
    };
  }

  /** Sends the request if the form is complete, or else shows what is missing. */
  protected save(send: () => Observable<unknown>): void {
    this.submitted = true;
    // "Not in the past" depends on the clock, so it is checked again
    this.eventForm.updateValueAndValidity();
    if (this.eventForm.invalid) {
      this.scrollTo('.campus-error:not(:empty)');
      return;
    }
    if (this.saving) return;

    this.saving = true;
    this.saveFailed = false;
    send().subscribe({
      next: () => {
        this.saving = false;
        this.state = 'saved';
        this.scrollTo('h1');
      },
      error: (error) => {
        console.error('Error saving event:', error);
        this.saving = false;
        this.saveFailed = true;
      }
    });
  }

  /** On a phone the button is far below the fields and the heading. */
  private scrollTo(selector: string): void {
    // After the page has been updated
    setTimeout(() => this.host.nativeElement.querySelector(selector)?.scrollIntoView({ block: 'center' }));
  }

  private loadEvents(): void {
    this.eventService.getEvents().subscribe({
      next: (events) => {
        this.events = events;
        this.refresh();
      },
      // The form works without the other events, so this is not shown to the user
      error: (error) => console.error('Error fetching events:', error)
    });
  }

  private refresh(): void {
    const { date, time, place } = this.eventForm.getRawValue();
    this.weekLabel = weekLabel(this.monday);
    this.weekMove = weekMove(this.days, this.monday);
    this.days = buildWeek(this.monday).map(day => {
      const events = this.events
        .map(({ _id, name, date_time }) => ({ id: _id, name, date: new Date(date_time) }))
        .filter(event => !isNaN(event.date.getTime()) && toDateKey(event.date) === day.key)
        .sort((a, b) => a.date.getTime() - b.date.getTime())
        .map(event => ({ id: event.id, label: `${toTimeLabel(event.date)} ${event.name}` }));
      return { ...day, events: events.slice(0, EVENTS_PER_DAY), hiddenCount: Math.max(0, events.length - EVENTS_PER_DAY) };
    });

    const selectedDate = parseDateKey(date);
    this.selectedDay = selectedDate
      ? buildWeek(startOfWeek(selectedDate)).find(({ key }) => key === date)
      : undefined;
    const day = this.selectedDay;
    this.pins = CAMPUS_PLACES.map(campusPlace => {
      const selected = campusPlace.id === place;
      const chips = selected && day ? [{ text: `${day.shortName} ${time || '--:--'}`, color: day.color }] : [];
      return { place: campusPlace, selected, chips };
    });
    this.highlights = this.pins
      .filter(pin => pin.selected)
      .map(pin => ({ place: pin.place, color: day?.color ?? '#fff' }));
  }
}
