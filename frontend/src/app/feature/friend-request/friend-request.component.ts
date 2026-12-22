import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { Friend } from '../../interfaces/friend.medel';
import { userInterface } from '../../interfaces/user.model';
import { FriendListBase } from '../../shared/friend-list.base';

@Component({
    selector: 'app-friend-request',
    templateUrl: './friend-request.component.html',
    styleUrl: './friend-request.component.css',
    standalone: false
})
export class FriendRequestComponent extends FriendListBase {

  protected loadFriends(userId: string): Observable<Friend[]> {
    return this.friendService.getAllFriendPendingByUserId1(userId);
  }

  acceptedFriend(requester: userInterface): void {
    this.isLoading = true;

    if (!this.currentUserId || !requester?._id) {
      console.error('User IDs are required');
      return;
    }

    this.friendService.updateFriendStatusAccepted(this.currentUserId, requester._id).subscribe({
      next: () => this.refreshWithAlert('เป็นเพื่อนกันแล้ว'),
      error: (error) => {
        console.error('Error updating friend status:', error);
        this.alert.show('เกิดข้อผิดพลาดโปรดลองใหม่');
      }
    });
  }

}
