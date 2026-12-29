import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MapPin } from '../../components/campus-map/campus-map.component';
import { MapHighlight } from '../../components/campus-picture/campus-picture.component';
import { EventMember, joinErrorText, JOINED_STATUS } from '../../interfaces/participant.model';
import { EventService } from '../../service/event/event.service';
import { ParticipantService } from '../../service/participant/participant.service';
import { SessionService } from '../../service/session/session.service';
import { PlannedEvent, planEvents } from '../../shared/plan';
import { toBuddhistYear } from '../../shared/week';

/** One event with its place on the map, the people who go and the comments. */
@Component({
    selector: 'app-event-info',
    templateUrl: './event-info.component.html',
    styleUrl: './event-info.component.css',
    standalone: false
})
export class EventInfoComponent implements OnInit {
  private eventService = inject(EventService);
  private participantService = inject(ParticipantService);
  private userId = inject(SessionService).userObjectId || '';
  private eventId = inject(ActivatedRoute).snapshot.paramMap.get('id') || '';

  state: 'loading' | 'ready' | 'failed' = 'loading';
  item?: PlannedEvent;
  year = 0;
  creatorName = '';
  /** Undefined while they are being loaded. */
  members?: EventMember[];
  pins: MapPin[] = [];
  highlights: MapHighlight[] = [];
  membersFailed = false;
  /** Leaving has to be confirmed. */
  asking = false;
  /** True until the members show the change, so that nobody joins twice. */
  saving = false;
  saveError = '';

  ngOnInit(): void {
    this.eventService.getEventById(this.eventId).subscribe({
      // The backend answers with null when the event is gone
      next: (event) => {
        this.item = event ? planEvents([event], this.userId)[0] : undefined;
        this.state = this.item ? 'ready' : 'failed';
        if (this.item) this.showItem(this.item);
      },
      error: (error) => {
        console.error('Error fetching event:', error);
        this.state = 'failed';
      }
    });
  }

  get hasJoined(): boolean {
    return !!this.members?.some(member => member._id === this.userId);
  }

  toggleJoin(): void {
    if (this.saving) return;
    this.saving = true;
    this.saveError = '';
    const request = this.hasJoined
      ? this.participantService.leaveEvent(this.userId, this.eventId)
      // The backend assigns the real participantId
      : this.participantService.joinEvent({
        participantId: 0, member: this.userId, eventId: this.eventId, status: JOINED_STATUS
      });

    request.subscribe({
      next: () => {
        this.asking = false;
        this.loadMembers();
      },
      error: (error) => {
        console.error('Error updating participation:', error);
        this.saving = false;
        this.saveError = joinErrorText(error);
      }
    });
  }

  private showItem({ event, day, time, place }: PlannedEvent): void {
    this.year = toBuddhistYear(day.date);
    if (place) {
      this.pins = [{ place, selected: true, chips: [{ text: `${day.shortName} ${time}`, color: day.color }] }];
      this.highlights = [{ place, color: day.color }];
    }
    this.loadMembers();
    this.eventService.getCreatorNameByObjectId(event.creator).subscribe({
      next: ({ username }) => this.creatorName = username,
      error: (error) => console.error('Error fetching creator name:', error)
    });
  }

  loadMembers(): void {
    this.membersFailed = false;
    const show = (members?: EventMember[]) => {
      this.members = members;
      this.membersFailed = !members;
      this.saving = false;
    };
    this.participantService.getEventMembers(this.eventId).subscribe({
      next: show,
      error: (error) => {
        console.error('Error fetching participants:', error);
        show();
      }
    });
  }
}
