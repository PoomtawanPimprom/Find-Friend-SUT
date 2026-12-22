import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Event } from '../../interfaces/event.model';
import { ApiService } from '../api/api.service';

@Injectable({
  providedIn: 'root'
})
export class EventService {

  constructor(private api: ApiService) { }

  getEvents(): Observable<Event[]> {
    return this.api.get<Event[]>('/event');
  }

  getEventsByCreator(creatorId: string): Observable<Event[]> {
    return this.api.get<Event[]>(`/event/creator/${creatorId}`);
  }

  getEventById(eventObjId: string): Observable<Event> {
    return this.api.get<Event>(`/event/${eventObjId}`);
  }

  getCreatorNameByObjectId(objectId: string): Observable<{ username: string }> {
    return this.api.get<{ username: string }>(`/event/username/${objectId}`);
  }

  createEvent(eventData: Event): Observable<any> {
    return this.api.post('/event', eventData);
  }

  updateEvent(eventObjId: string, eventData: Event): Observable<any> {
    return this.api.put(`/event/${eventObjId}`, eventData);
  }

  deleteEventById(eventObjId: string): Observable<void> {
    return this.api.delete<void>(`/event/${eventObjId}`);
  }

}
