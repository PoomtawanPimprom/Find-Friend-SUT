import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Friend } from '../../interfaces/friend.medel';
import { userInterface } from '../../interfaces/user.model';
import { ApiService } from '../api/api.service';

@Injectable({
  providedIn: 'root'
})
export class FriendService {

  constructor(private api: ApiService) { }

  // ดึงข้อมูลเพื่อนที่มีสถานะ accepted
  getAllFriendsAcceptedByUserId(userId: string): Observable<Friend[]> {
    return this.api.get<Friend[]>(`/friend/accepted/${userId}`);
  }

  // ดึงข้อมูลเพื่อนที่มีสถานะ pending
  getAllFriendPendingByUserId1(userId1: string): Observable<Friend[]> {
    return this.api.get<Friend[]>(`/friend/pending/${userId1}`);
  }

  // ดึงคำขอที่ผู้ใช้ส่งไปและยังไม่ได้รับคำตอบ
  getSentRequests(userId: string): Observable<Friend[]> {
    return this.api.get<Friend[]>(`/friend/sent/${userId}`);
  }

  getInfoUserId(userId: string): Observable<any> {
    return this.api.get<any>(`/user/friend/${userId}`);
  }

  getAllUser(): Observable<userInterface[]> {
    return this.api.get<userInterface[]>('/user');
  }

  /** @deprecated Use EventService.getEventsByCreator. Only the unrouted components in pages/ still call this. */
  getEventsByCreator(creatorId: string): Observable<Event[]> {
    return this.api.get<Event[]>(`/event/creator/${creatorId}`);
  }

  updateFriendStatusAccepted(userId1: string, userId2: string): Observable<any> {
    return this.api.put('/friend/updateFriendAccepted', { userId1, userId2 });
  }

  addFriends(userId1: string, userId2: string): Observable<any> {
    return this.api.post('/user/addFriend', { userId1, userId2 });
  }

  /** With a status, answers 404 instead of deleting when the status has changed since. */
  deleteFriend(userId1: string, userId2: string, status?: 'pending' | 'accepted'): Observable<any> {
    return this.api.delete(`/friend/deleteFriend/${userId1}/${userId2}${status ? `?status=${status}` : ''}`);
  }

}
