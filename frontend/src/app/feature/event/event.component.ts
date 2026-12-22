import { Component, OnInit } from '@angular/core';
import { EventListBase } from '../../shared/event-list.base';

@Component({
  selector: 'app-event',
  templateUrl: './event.component.html',
  styleUrl: './event.component.css'
})
export class EventComponent extends EventListBase implements OnInit {

  ngOnInit(): void {
    this.eventService.getEvents().subscribe({
      next: (events) => this.setEvents(events),
      error: (error) => console.error('Error fetching events:', error)
    });
  }

  onMyEvent(): void {
    this.router.navigate(['/event/myevent']);
  }

}
