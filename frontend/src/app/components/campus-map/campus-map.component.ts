import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CAMPUS_MAP_SIZE, CampusPlace } from '../../shared/campus-places';

const RING_WIDTH = 20;

export interface MapPin {
  place: CampusPlace;
  selected: boolean;
  /** Short coloured notes on the pin, such as "ศ 17:30". */
  chips: { text: string; color: string }[];
}

export interface MapHighlight {
  place: CampusPlace;
  color: string;
}

/** Drawing of the campus with a pin for each given place. */
@Component({
    selector: 'app-campus-map',
    templateUrl: './campus-map.component.html',
    styleUrl: './campus-map.component.css',
    standalone: false
})
export class CampusMapComponent {
  @Input() pins: MapPin[] = [];
  @Output() pinSelect = new EventEmitter<CampusPlace>();

  readonly size = CAMPUS_MAP_SIZE;
  readonly viewBox = `0 0 ${CAMPUS_MAP_SIZE.width} ${CAMPUS_MAP_SIZE.height}`;
  areas: { x: number; y: number; rx: number; ry: number; color: string }[] = [];

  /** Highlights at the same place are drawn as rings around each other. */
  @Input() set highlights(highlights: MapHighlight[]) {
    this.areas = highlights.map(({ place, color }, index) => {
      const inside = highlights.slice(index + 1).filter(other => other.place === place).length;
      const { x, y, rx, ry } = place.area;
      return { x, y, rx: rx + inside * RING_WIDTH, ry: ry + inside * RING_WIDTH, color };
    });
  }
}
