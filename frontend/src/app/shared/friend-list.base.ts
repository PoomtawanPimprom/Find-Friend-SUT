import { Directive, inject, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { Event } from '../interfaces/event.model';
import { Friend } from '../interfaces/friend.medel';
import { userInterface } from '../interfaces/user.model';
import { EventService } from '../service/event/event.service';
import { FriendService } from '../service/friend/friend.service';
import { SessionService } from '../service/session/session.service';
import { AlertState } from './alert-state';
import { ALL_INSTITUTES, matchesUserFilter } from './institutes';

const RELOAD_DELAY_MS = 2500;

/** Loading, filtering and deleting shared by the "friends" and "friend requests" pages. */
@Directive()
export abstract class FriendListBase implements OnInit {
  protected friendService = inject(FriendService);
  private eventService = inject(EventService);

  protected currentUserId: string | null = inject(SessionService).userObjectId;

  friends: Friend[] = [];
  filteredFriends: Friend[] = [];
  selectedInstitute: string = ALL_INSTITUTES;
  search: string = '';

  user?: userInterface;
  events: Event[] = [];

  readonly alert = new AlertState();
  isLoading: boolean = false;

  /** The friendships to list on the page. */
  protected abstract loadFriends(userId: string): Observable<Friend[]>;

  ngOnInit(): void {
    this.fetchFriendData();
  }

  onSearchFriend(): void {
    this.applyFilter();
  }

  // กรองเพื่อนตามสำนักวิชา
  onFilterInstitute(institute: string): void {
    this.selectedInstitute = institute;
    this.applyFilter();
  }

  /** The friend's side of the friendship, whichever user sent the request. */
  otherUser(friend: Friend): userInterface {
    return this.isCurrentUser(friend.userId1) ? friend.userId2 : friend.userId1;
  }

  deleteFriend(friend: Friend): void {
    this.isLoading = true;
    const self = this.isCurrentUser(friend.userId1) ? friend.userId1 : friend.userId2;

    this.friendService.deleteFriend(self._id, this.otherUser(friend)._id).subscribe({
      next: () => this.refreshWithAlert('ลบเพื่อนสำเร็จ'),
      error: (error) => {
        console.error('Error deleting friend:', error);
        this.alert.show('เกิดข้อผิดพลาดในการลบเพื่อน');
      }
    });
  }

  /** Keeps the loading screen up for a moment, then reloads the page. */
  protected refreshWithAlert(message: string): void {
    this.alert.show(message);
    this.fetchFriendData();
    setTimeout(() => {
      this.isLoading = false;
      window.location.reload();
    }, RELOAD_DELAY_MS);
  }

  private fetchFriendData(): void {
    const userId = this.currentUserId || '';

    this.loadFriends(userId).subscribe({
      next: (friends) => {
        this.friends = friends;
        this.applyFilter();
      },
      error: (error) => console.error('Error fetching friends:', error)
    });

    this.friendService.getInfoUserId(userId).subscribe({
      next: (user) => this.user = user,
      error: (error) => console.error('Error fetching user:', error)
    });

    if (userId) {
      this.eventService.getEventsByCreator(userId).subscribe({
        next: (events) => this.events = events,
        error: (error) => console.error('Error fetching events by creator:', error)
      });
    }
  }

  private applyFilter(): void {
    this.filteredFriends = this.friends.filter(friend =>
      matchesUserFilter(this.otherUser(friend), this.selectedInstitute, this.search));
  }

  private isCurrentUser(user: userInterface): boolean {
    return user._id === this.currentUserId;
  }
}
