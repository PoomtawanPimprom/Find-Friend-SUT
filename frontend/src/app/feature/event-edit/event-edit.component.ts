import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EventFormBase } from '../../shared/event-form.base';

@Component({
    selector: 'app-event-edit',
    templateUrl: '../../shared/event-form.html',
    styleUrl: '../../shared/event-form.css',
    standalone: false
})
export class EventEditComponent extends EventFormBase implements OnInit {
  readonly texts = { title: 'แก้ไขกิจกรรม', submit: 'บันทึกการแก้ไข', saved: 'บันทึกแล้ว' };
  readonly canAddAnother = false;
  private eventId: string = inject(ActivatedRoute).snapshot.paramMap.get('id') || '';

  override ngOnInit(): void {
    super.ngOnInit();
    this.state = 'loading';
    this.eventService.getEventById(this.eventId).subscribe({
      next: (event) => {
        // Deleted: the backend answers with null. Only the creator can save changes.
        if (!event || event.creator !== this.creator) {
          this.state = 'failed';
          return;
        }
        this.fillForm(event);
        this.state = 'ready';
      },
      error: (error) => {
        console.error('Error fetching event data:', error);
        this.state = 'failed';
      }
    });
  }

  onSubmit(): void {
    this.save(() => this.eventService.updateEvent(this.eventId, this.buildEvent(this.eventId, this.eventId)));
  }
}
