import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { Observable } from 'rxjs';
import { CampusService, Person, Relation } from '../../service/campus/campus.service';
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
  private campusService = inject(CampusService);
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
    this.save(this.friendService.deleteFriend(this.userId, user._id, relation === 'friend' ? 'accepted' : 'pending'), 'none', message);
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
        // The other person was first, for example by accepting the request
        if (error.status === 400 || error.status === 404) {
          this.reload(person);
        } else {
          this.saving = false;
          this.failed = true;
        }
      }
    });
  }

  private reload(person: Person): void {
    this.campusService.loadRelations().subscribe({
      next: (relations) => {
        this.saving = false;
        this.asking = false;
        person.relation = relations.get(person.user._id) ?? 'none';
        this.changed.emit(`สถานะกับ${person.user.name}เปลี่ยนไปก่อนแล้ว ตอนนี้แสดงสถานะล่าสุด`);
      },
      error: (error) => {
        console.error('Error fetching friendships:', error);
        this.saving = false;
        this.failed = true;
      }
    });
  }
}
