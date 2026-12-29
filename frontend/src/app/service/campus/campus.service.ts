import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, throwError } from 'rxjs';
import { Friend } from '../../interfaces/friend.medel';
import { userInterface } from '../../interfaces/user.model';
import { PlannedEvent, planEvents } from '../../shared/plan';
import { addDays, toDateKey } from '../../shared/week';
import { EventService } from '../event/event.service';
import { FriendService } from '../friend/friend.service';
import { ParticipantService } from '../participant/participant.service';
import { SessionService } from '../session/session.service';

/** `request`: the person asked to be friends. `sent`: the current user asked. */
export type Relation = 'none' | 'friend' | 'request' | 'sent';

export interface Person {
  user: userInterface;
  relation: Relation;
  /** Events of the next seven days that the person organises or joined. */
  plans: PlannedEvent[];
}

export interface Plans {
  users: userInterface[];
  items: PlannedEvent[];
  /** Who joined each event, by event id. */
  members: Record<string, userInterface[]>;
}

const DAYS_AHEAD = 7;

/** Brings together who goes where and who is friends with whom. */
@Injectable({
  providedIn: 'root'
})
export class CampusService {
  private eventService = inject(EventService);
  private friendService = inject(FriendService);
  private participantService = inject(ParticipantService);
  private session = inject(SessionService);

  loadPlans(): Observable<Plans> {
    return forkJoin({
      users: this.friendService.getAllUser(),
      events: this.eventService.getEvents(),
      joined: this.participantService.getJoined()
    }).pipe(map(({ users, events, joined }) => {
      const usersById = new Map(users.map(user => [user._id, user]));
      const members: Record<string, userInterface[]> = {};
      events.forEach(event => members[event._id] = []);
      for (const { member, eventId } of joined) {
        const user = usersById.get(member);
        if (user && members[eventId] && !members[eventId].includes(user)) members[eventId].push(user);
      }
      return { users, items: planEvents(events, this.session.userObjectId || ''), members };
    }));
  }

  /** Everyone, the current user included. */
  loadPeople(): Observable<Person[]> {
    const userId = this.session.userObjectId || '';
    return forkJoin({
      plans: this.loadPlans(),
      friends: this.emptyIfNone(this.friendService.getAllFriendsAcceptedByUserId(userId)),
      requests: this.emptyIfNone(this.friendService.getAllFriendPendingByUserId1(userId)),
      sent: this.friendService.getSentRequests(userId)
    }).pipe(map(({ plans, friends, requests, sent }) => {
      const relations = new Map<string, Relation>();
      // An account that is gone comes back as null
      sent.forEach(({ userId1 }) => userId1 && relations.set(userId1._id, 'sent'));
      requests.forEach(({ userId2 }) => userId2 && relations.set(userId2._id, 'request'));
      friends.forEach(({ userId1, userId2 }) => {
        const other = userId1?._id === userId ? userId2 : userId1;
        if (other) relations.set(other._id, 'friend');
      });

      const end = toDateKey(addDays(new Date(), DAYS_AHEAD));
      const ahead = plans.items.filter(item => !item.hasStarted && item.day.key < end);
      return plans.users.map(user => ({
        user,
        relation: relations.get(user._id) ?? 'none',
        plans: ahead.filter(({ event }) => event.creator === user._id || plans.members[event._id].includes(user))
      }));
    }));
  }

  /** The backend answers 404 when there are no friends or requests. */
  private emptyIfNone(request: Observable<Friend[]>): Observable<Friend[]> {
    return request.pipe(catchError(error => error.status === 404 ? of([]) : throwError(() => error)));
  }
}
