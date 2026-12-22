import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EventFormBase } from '../../shared/event-form.base';

@Component({
    selector: 'app-event-edit',
    templateUrl: './event-edit.component.html',
    styleUrls: ['./event-edit.component.css'],
    standalone: false
})
export class EventEditComponent extends EventFormBase {
  private eventId: string = inject(ActivatedRoute).snapshot.paramMap.get('id') || '';

  override ngOnInit(): void {
    super.ngOnInit();
    this.eventService.getEventById(this.eventId).subscribe({
      next: ({ name, location, date_time, description, image }) => {
        this.eventForm.patchValue({ name, location, date_time, description });
        this.imageBase64 = image;
      },
      error: (error) => console.error('Error fetching event data:', error)
    });
  }

  onSubmit(): void {
    if (this.eventForm.valid) {
      const request = this.eventService.updateEvent(this.eventId, this.buildEvent(this.eventId, this.eventId));
      this.save(request, 'แก้ไขข้อมูลสำเร็จ', 'Error updating event:');
    }
  }

}
