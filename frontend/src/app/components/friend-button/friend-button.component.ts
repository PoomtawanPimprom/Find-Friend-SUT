import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { Observable } from 'rxjs';
import { Person, Relation } from '../../service/campus/campus.service';
import { FriendService } from '../../service/friend/friend.service';
import { SessionService } from '../../service/session/session.service';

/** The next step between the current user and a person: ask, answer, take back or end the friendship. */
@Component({
    selector: 'app-friend-button',
    templateUrl: './friend-button.component.html',
    styleUrl: './friend-button.component.css',
    standalone: false
})
export class FriendButtonComponent {
  private friendService = inject(FriendService);
  private userId = inject(SessionService).userObjectId || '';

  /** Offers to end an existing friendship. */
  @Input() canRemoveFriend = false;
  /** Sends what has happened, after `person.relation` was updated. */
  @Output() changed = new EventEmitter<string>();

  person!: Person;
  asking = false;
  saving = false;
  failed = false;

  @Input({ required: true, alias: 'person' }) set shownPerson(person: Person) {
    this.person = person;
    this.asking = false;
    this.failed = false;
  }

  get isMe(): boolean {
    return this.person.user._id === this.userId;
  }

  add(): void {
    this.save(this.friendService.addFriends(this.person.user._id, this.userId), 'sent',
      `ส่งคำขอถึง${this.person.user.name}แล้ว`);
  }

  accept(): void {
    this.save(this.friendService.updateFriendStatusAccepted(this.userId, this.person.user._id), 'friend',
      `เป็นเพื่อนกับ${this.person.user.name}แล้ว`);
  }

  /** Ends the friendship, or drops the request of either side. */
  remove(): void {
    const { relation, user } = this.person;
    const message = relation === 'friend' ? `ลบ${user.name}ออกจากเพื่อนแล้ว`
      : relation === 'sent' ? `ยกเลิกคำขอถึง${user.name}แล้ว` : `ลบคำขอของ${user.name}แล้ว`;
    this.save(this.friendService.deleteFriend(this.userId, user._id), 'none', message);
  }

  private save(request: Observable<unknown>, relation: Relation, message: string): void {
    if (this.saving) return;
    const { person } = this;
    this.saving = true;
    this.failed = false;
    request.subscribe({
      next: () => {
        this.saving = false;
        this.asking = false;
        person.relation = relation;
        this.changed.emit(message);
      },
      error: (error) => {
        console.error('Error updating friendship:', error);
        this.saving = false;
        this.failed = true;
      }
    });
  }
}
