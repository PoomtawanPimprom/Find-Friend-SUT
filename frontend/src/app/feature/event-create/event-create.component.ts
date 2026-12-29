import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EventFormBase } from '../../shared/event-form.base';
import { parseDateKey, toDateKey } from '../../shared/week';

@Component({
    selector: 'app-event-create',
    templateUrl: '../../shared/event-form.html',
    styleUrl: '../../shared/event-form.css',
    standalone: false
})
export class EventCreateComponent extends EventFormBase implements OnInit {
  readonly texts = { title: 'ชวนเพื่อนไปไหนดี', submit: 'ปักหมุดกิจกรรม', saved: 'ปักหมุดแล้ว' };
  readonly canAddAnother = true;
  private requestedDate = inject(ActivatedRoute).snapshot.queryParamMap.get('date');

  override ngOnInit(): void {
    super.ngOnInit();
    const requested = parseDateKey(this.requestedDate);
    const date = requested && toDateKey(requested) > this.today ? toDateKey(requested) : this.today;
    this.eventForm.patchValue({ date });
  }

  onSubmit(): void {
    // The backend assigns the real ids
    this.save(() => this.eventService.createEvent(this.buildEvent('', '0')));
  }

  override onAddAnother(): void {
    // The day stays, since it is often the same one
    this.eventForm.reset({ date: this.eventForm.value.date });
    this.imageBase64 = '';
    super.onAddAnother();
  }
}
