import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { Friend } from '../../interfaces/friend.medel';
import { FriendListBase } from '../../shared/friend-list.base';

@Component({
    selector: 'app-friend',
    templateUrl: './friend.component.html',
    styleUrl: './friend.component.css',
    standalone: false
})
export class FriendComponent extends FriendListBase {

  protected loadFriends(userId: string): Observable<Friend[]> {
    return this.friendService.getAllFriendsAcceptedByUserId(userId);
  }

}
