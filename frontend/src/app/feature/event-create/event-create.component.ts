import { Component } from '@angular/core';
import { EventFormBase } from '../../shared/event-form.base';

@Component({
    selector: 'app-event-create',
    templateUrl: './event-create.component.html',
    styleUrls: ['./event-create.component.css'],
    standalone: false
})
export class EventCreateComponent extends EventFormBase {

  onSubmit(): void {
    if (this.eventForm.valid) {
      // The backend assigns the real ids
      const request = this.eventService.createEvent(this.buildEvent('', '0'));
      this.save(request, 'เพิ่มกิจกรรมสำเร็จ', 'Error creating event:');
    }
  }

}
