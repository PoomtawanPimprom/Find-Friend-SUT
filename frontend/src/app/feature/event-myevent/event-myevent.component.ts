import { Component, inject, OnInit } from '@angular/core';
import { SessionService } from '../../service/session/session.service';
import { AlertState } from '../../shared/alert-state';
import { EventListBase } from '../../shared/event-list.base';

@Component({
    selector: 'app-event-myevent',
    templateUrl: './event-myevent.component.html',
    styleUrl: './event-myevent.component.css',
    standalone: false
})
export class EventMyeventComponent extends EventListBase implements OnInit {
  private session = inject(SessionService);

  readonly alert = new AlertState();
  showConfirm: boolean = false;
  confirmMessage: string = '';
  private eventIdToDelete: string | null = null;

  ngOnInit(): void {
    const creatorId = this.session.userObjectId;
    if (creatorId) {
      this.eventService.getEventsByCreator(creatorId).subscribe({
        next: (events) => this.setEvents(events),
        error: (error) => console.error('Error fetching events by creator:', error)
      });
    }
  }

  onAddEvent(): void {
    this.router.navigate(['/event/myevent/create']);
  }

  onEditEvent(eventObjId: string): void {
    this.router.navigate([`/event/myevent/edit/${eventObjId}`]);
  }

  onDeleteEvent(eventObjId: string): void {
    this.confirmMessage = 'คุณต้องการลบกิจกรรมนี้ ?';
    this.showConfirm = true;
    this.eventIdToDelete = eventObjId;
  }

  onConfirmDelete(): void {
    if (this.eventIdToDelete === null) return;

    this.eventService.deleteEventById(this.eventIdToDelete).subscribe({
      next: () => {
        this.setEvents(this.events.filter(event => event._id !== this.eventIdToDelete));
        this.alert.flash('ลบกิจกรรมสำเร็จ');
        this.showConfirm = false;
      },
      error: (error) => console.error('เกิดข้อผิดพลาดขณะลบกิจกรรม:', error)
    });
  }

  onCloseConfirm(): void {
    this.showConfirm = false;
    this.eventIdToDelete = null;
  }

}
