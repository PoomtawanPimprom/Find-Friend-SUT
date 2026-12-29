import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CAMPUS_MAP_SIZE, CampusPlace } from '../../shared/campus-places';
import { MapHighlight } from '../campus-picture/campus-picture.component';

export interface MapPin {
  place: CampusPlace;
  selected: boolean;
  /** Short coloured notes on the pin, such as "ศ 17:30". */
  chips: { text: string; color: string }[];
}

/** The whole campus with a pin for each given place. */
@Component({
    selector: 'app-campus-map',
    templateUrl: './campus-map.component.html',
    styleUrl: './campus-map.component.css',
    standalone: false
})
export class CampusMapComponent {
  @Input() pins: MapPin[] = [];
  @Input() highlights: MapHighlight[] = [];
  /** Without it the pins cannot be chosen. */
  @Input() interactive = true;
  @Output() pinSelect = new EventEmitter<CampusPlace>();

  readonly size = CAMPUS_MAP_SIZE;
}
