import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Event } from '../../interfaces/event.model';
import { Participant } from '../../interfaces/participant.model';
import { EventService } from '../../service/event/event.service';
import { ParticipantService } from '../../service/participant/participant.service';
import { SessionService } from '../../service/session/session.service';
import { AlertState } from '../../shared/alert-state';

const JOINED_STATUS = 'เข้าร่วม';

@Component({
    selector: 'app-event-info',
    templateUrl: './event-info.component.html',
    styleUrl: './event-info.component.css',
    standalone: false
})
export class EventInfoComponent implements OnInit {

  selectedEvent?: Event;
  isJoined: boolean = false;
  member: string = '';
  creatorName: string = '';
  participantCount: number = 0;
  readonly alert = new AlertState();
  showConfirm: boolean = false;
  confirmMessage: string = '';

  constructor(
    private route: ActivatedRoute,
    private eventService: EventService,
    private participantService: ParticipantService,
    private session: SessionService,
  ) { }

  private get eventObjId(): string {
    return this.route.snapshot.paramMap.get('id') || '';
  }

  ngOnInit(): void {
    const eventObjId = this.eventObjId;
    if (!eventObjId) return;

    this.eventService.getEventById(eventObjId).subscribe({
      next: (event) => {
        this.selectedEvent = event;
        this.member = this.session.userObjectId || '';
        this.loadCreatorName(event.creator);
        this.loadParticipantCount(eventObjId);
        this.loadJoinStatus(eventObjId);
      },
      error: (error) => console.error('Error fetching event:', error)
    });
  }

  onJoinEvent(): void {
    const eventObjId = this.eventObjId;
    if (!eventObjId || !this.member) return;

    if (this.isJoined) {
      this.confirmMessage = 'คุณต้องการยกเลิกการเข้าร่วมกิจกรรมนี้ ?';
      this.showConfirm = true;
      return;
    }

    const participantData: Participant = {
      participantId: 0, // The backend assigns the real id
      member: this.member,
      eventId: eventObjId,
      status: JOINED_STATUS,
    };
    this.participantService.joinEvent(participantData).subscribe({
      next: () => {
        this.isJoined = true;
        this.participantCount += 1;
        this.alert.flash('เข้าร่วมกิจกรรมสำเร็จ');
      },
      error: (error) => console.error('Error joining the event:', error)
    });
  }

  onConfirmLeave(): void {
    const eventObjId = this.eventObjId;
    if (eventObjId && this.member) {
      this.participantService.leaveEvent(this.member, eventObjId).subscribe({
        next: () => {
          this.isJoined = false;
          this.participantCount -= 1;
          this.alert.flash('ยกเลิกการเข้าร่วมกิจกรรมสำเร็จ');
        },
        error: (error) => console.error('Error leaving the event:', error)
      });
    }
    this.showConfirm = false;
  }

  onCloseConfirm(): void {
    this.showConfirm = false;
  }

  private loadCreatorName(creatorId: string): void {
    this.creatorName = creatorId; // Shown until the username arrives
    this.eventService.getCreatorNameByObjectId(creatorId).subscribe({
      next: ({ username }) => this.creatorName = username,
      error: (error) => console.error('Error fetching creator name:', error)
    });
  }

  private loadParticipantCount(eventObjId: string): void {
    this.participantService.getParticipantCount(eventObjId).subscribe({
      next: ({ count }) => this.participantCount = count,
      error: (error) => console.error('Error fetching participant count:', error)
    });
  }

  private loadJoinStatus(eventObjId: string): void {
    if (!this.member) return;

    this.participantService.getParticipantStatus(this.member, eventObjId).subscribe({
      next: (participant) => {
        if (participant) {
          this.isJoined = participant.status === JOINED_STATUS;
        }
      },
      error: (error) => console.error('Error checking participant status:', error)
    });
  }

}
