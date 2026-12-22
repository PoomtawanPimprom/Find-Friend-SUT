import { Component, OnInit } from '@angular/core';
import { userInterface } from '../../interfaces/user.model';
import { FriendService } from '../../service/friend/friend.service';
import { SessionService } from '../../service/session/session.service';
import { AlertState } from '../../shared/alert-state';
import { ALL_INSTITUTES, matchesUserFilter } from '../../shared/institutes';

@Component({
    selector: 'app-friend-info',
    templateUrl: './friend-info.component.html',
    styleUrl: './friend-info.component.css',
    standalone: false
})
export class FriendInfoComponent implements OnInit {

  private currentUserId: string | null = this.session.userObjectId;

  users: userInterface[] = [];
  filteredUser: userInterface[] = [];
  selectedInstitute: string = ALL_INSTITUTES;
  search: string = '';
  selectedFriend: any = null; // เพื่อนที่เปิดดูใน modal
  readonly alert = new AlertState();

  constructor(private friendService: FriendService, private session: SessionService) { }

  ngOnInit(): void {
    this.fetchUsersData();
  }

  pendingFriend(user: userInterface): void {
    if (!user?._id || !this.currentUserId) {
      console.error('User IDs are required');
      return;
    }

    if (user._id === this.currentUserId) {
      console.error('Cannot add yourself as a friend');
      this.alert.show('ไม่สามารถเพิ่มตัวเองเป็นเพื่อนได้');
      return;
    }

    this.friendService.addFriends(user._id, this.currentUserId).subscribe({
      next: () => {
        this.alert.show('เพิ่มเพื่อนสำเร็จ');
        this.fetchUsersData();
      },
      error: (error) => {
        console.error('Error add friend:', error);
        this.alert.show('เกิดข้อผิดพลาดโปรดลองใหม่');
      }
    });
  }

  onSearchFriend(): void {
    this.applyFilter();
  }

  // กรองผู้ใช้ตามสำนักวิชา
  onFilterInstitute(institute: string): void {
    this.selectedInstitute = institute;
    this.applyFilter();
  }

  isPendingRequest(friend: any): boolean {
    return friend.status === 'pending';
  }

  openFriendModal(friend: userInterface): void {
    this.selectedFriend = friend;
  }

  closeModal(): void {
    this.selectedFriend = null;
    this.alert.hide();
  }

  private fetchUsersData(): void {
    this.friendService.getAllUser().subscribe({
      next: (users) => {
        this.users = users;
        this.filteredUser = users;
      },
      error: (error) => console.error('Error fetching users:', error)
    });
  }

  private applyFilter(): void {
    this.filteredUser = this.users.filter(user =>
      matchesUserFilter(user, this.selectedInstitute, this.search));
  }

}
