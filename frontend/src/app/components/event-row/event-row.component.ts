import { Component, Input } from '@angular/core';
import { EventMember } from '../../interfaces/participant.model';
import { PlannedEvent } from '../../shared/plan';
import { toBuddhistYear } from '../../shared/week';
import { MapHighlight } from '../campus-picture/campus-picture.component';

/** One event in a list: when, what, who and where. Buttons go inside the element. */
@Component({
    selector: 'app-event-row',
    templateUrl: './event-row.component.html',
    styleUrl: './event-row.component.css',
    standalone: false
})
export class EventRowComponent {
  @Input() members?: EventMember[];

  item!: PlannedEvent;
  year = 0;
  highlights: MapHighlight[] = [];

  @Input({ required: true, alias: 'item' }) set plannedEvent(item: PlannedEvent) {
    this.item = item;
    this.year = toBuddhistYear(item.day.date);
    this.highlights = item.place ? [{ place: item.place, color: item.day.color }] : [];
  }
}
