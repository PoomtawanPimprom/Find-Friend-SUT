import { Component, inject, OnInit } from '@angular/core';
import { EventMember } from '../../interfaces/participant.model';
import { CampusService } from '../../service/campus/campus.service';
import { EventService } from '../../service/event/event.service';
import { ParticipantService } from '../../service/participant/participant.service';
import { SessionService } from '../../service/session/session.service';
import { matchesSearch, PlannedEvent, upcomingFirst } from '../../shared/plan';

type Tab = 'mine' | 'going';

/** The events the user organises, and the ones the user joined. */
@Component({
    selector: 'app-event-myevent',
    templateUrl: './event-myevent.component.html',
    styleUrl: './event-myevent.component.css',
    standalone: false
})
export class EventMyeventComponent implements OnInit {
  private campusService = inject(CampusService);
  private eventService = inject(EventService);
  private participantService = inject(ParticipantService);
  private userId = inject(SessionService).userObjectId || '';

  private items: PlannedEvent[] = [];
  state: 'loading' | 'ready' | 'failed' = 'loading';
  members: Record<string, EventMember[]> = {};
  search = '';
  tab: Tab = 'mine';
  tabs: { id: Tab; name: string; count: number }[] = [
    { id: 'mine', name: 'ฉันชวน', count: 0 },
    { id: 'going', name: 'ฉันไปด้วย', count: 0 },
  ];
  found: PlannedEvent[] = [];

  /** Event whose removal has to be confirmed. */
  askingId = '';
  saving = false;
  saveFailed = false;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.state = 'loading';
    this.campusService.loadPlans().subscribe({
      next: ({ items, members }) => {
        this.items = upcomingFirst(items);
        this.members = members;
        this.state = 'ready';
        this.refresh();
      },
      error: (error) => {
        console.error('Error fetching events:', error);
        this.state = 'failed';
      }
    });
  }

  selectTab(tab: Tab): void {
    this.tab = tab;
    this.ask('');
    this.refresh();
  }

  ask(eventId: string): void {
    this.askingId = eventId;
    this.saveFailed = false;
  }

  /** How many other people would miss the event. */
  othersGoing({ event }: PlannedEvent): number {
    return this.members[event._id].filter(member => member._id !== this.userId).length;
  }

  /** Deletes the user's own event, or leaves someone else's. */
  remove({ event, isMine }: PlannedEvent): void {
    if (this.saving) return;
    this.saving = true;
    this.saveFailed = false;
    const request = isMine
      ? this.eventService.deleteEventById(event._id)
      : this.participantService.leaveEvent(this.userId, event._id);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.askingId = '';
        if (isMine) {
          this.items = this.items.filter(item => item.event !== event);
        } else {
          this.members[event._id] = this.members[event._id].filter(member => member._id !== this.userId);
        }
        this.refresh();
      },
      error: (error) => {
        console.error('Error removing event:', error);
        this.saving = false;
        this.saveFailed = true;
      }
    });
  }

  refresh(): void {
    const lists: Record<Tab, PlannedEvent[]> = {
      mine: this.items.filter(item => item.isMine),
      // The user's own events are in the other list
      going: this.items.filter(item =>
        !item.isMine && this.members[item.event._id].some(member => member._id === this.userId))
    };
    this.tabs.forEach(tab => tab.count = lists[tab.id].length);
    this.found = lists[this.tab].filter(item => matchesSearch(item, this.search));
  }
}
