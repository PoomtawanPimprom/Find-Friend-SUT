import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { EventMember, Participant } from '../../interfaces/participant.model';
import { ApiService } from '../api/api.service';

@Injectable({
  providedIn: 'root'
})
export class ParticipantService {

  constructor(private api: ApiService) { }

  getParticipantCount(eventObjectId: string): Observable<{ count: number }> {
    return this.api.get<{ count: number }>(`/participant/count/${eventObjectId}`);
  }

  /** Who joined which event, for every event. */
  getJoined(): Observable<{ member: string; eventId: string }[]> {
    return this.api.get<{ member: string; eventId: string }[]>('/participant/joined');
  }

  getEventMembers(eventObjectId: string): Observable<EventMember[]> {
    return this.api.get<EventMember[]>(`/participant/event/${eventObjectId}`);
  }

  getParticipantStatus(member: string, eventObjectId: string): Observable<Participant> {
    return this.api.get<Participant>(`/participant?member=${member}&eventId=${eventObjectId}`);
  }

  joinEvent(participantData: Participant): Observable<any> {
    return this.api.post('/participant', participantData);
  }

  leaveEvent(member: string, eventObjectId: string): Observable<any> {
    return this.api.delete(`/participant?member=${member}&eventId=${eventObjectId}`);
  }

}
