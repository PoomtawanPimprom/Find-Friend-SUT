import { Component, inject, Input } from '@angular/core';
import { EventMember } from '../../interfaces/participant.model';
import { SessionService } from '../../service/session/session.service';

const FACES_SHOWN = 5;

/** Pictures and names of the people who go to an event. */
@Component({
    selector: 'app-member-faces',
    templateUrl: './member-faces.component.html',
    styleUrl: './member-faces.component.css',
    standalone: false
})
export class MemberFacesComponent {
  private userId = inject(SessionService).userObjectId;

  /** Undefined while they are being loaded. */
  @Input() members?: EventMember[];

  get faces(): EventMember[] {
    return (this.members ?? []).slice(0, FACES_SHOWN);
  }

  /** Example: "บอส ต้นกล้า และอีก 3 คน ไป" */
  get label(): string {
    if (!this.members) return '';
    if (this.members.length === 0) return 'ยังไม่มีใครลงชื่อไป';
    const names = this.faces.map(member => member._id === this.userId ? 'ฉัน' : member.name);
    const others = this.members.length - names.length;
    return `${names.join(' ')}${others ? ` และอีก ${others} คน` : ''} ไป`;
  }
}
