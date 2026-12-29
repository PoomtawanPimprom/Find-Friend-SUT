import { HttpTestingController } from '@angular/common/http/testing';
import { API_BASE_URL } from '../app/config/api.config';

export const ME = 'me';

export const user = (_id: string, details: object = {}) => ({ _id, name: `name ${_id}`, image: '', ...details });

export const event = (_id: string, location: string, date: Date, creator = 'someone') => ({
  _id, eventId: _id, image: '', name: `event ${_id}`, location, date_time: date.toISOString(), description: '', creator
});

interface CampusData {
  users?: object[];
  events?: object[];
  joined?: object[];
  friends?: object[];
  requests?: object[];
  sent?: object[];
}

/** Answers the requests for all users, events and who joined them. */
export function answerPlans(http: HttpTestingController, { users = [], events = [], joined = [] }: CampusData): void {
  http.expectOne(`${API_BASE_URL}/user`).flush(users);
  http.expectOne(`${API_BASE_URL}/event`).flush(events);
  http.expectOne(`${API_BASE_URL}/participant/joined`).flush(joined);
}

/** Also answers who is friends with the user. */
export function answerCampus(http: HttpTestingController, data: CampusData): void {
  answerPlans(http, data);
  answerRelations(http, data);
}

/** The backend answers 404 when there are no friends or requests. */
export function answerRelations(http: HttpTestingController, data: CampusData): void {
  for (const [path, friends] of [['accepted', data.friends], ['pending', data.requests]] as const) {
    const request = http.expectOne(`${API_BASE_URL}/friend/${path}/${ME}`);
    if (friends) request.flush(friends);
    else request.flush({ message: 'not found' }, { status: 404, statusText: 'Not Found' });
  }
  http.expectOne(`${API_BASE_URL}/friend/sent/${ME}`).flush(data.sent ?? []);
}
