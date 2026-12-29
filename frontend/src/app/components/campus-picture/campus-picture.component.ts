import { Component, Input, OnChanges } from '@angular/core';
import { CAMPUS_MAP_SIZE, CampusPlace } from '../../shared/campus-places';

const RING_WIDTH = 20;
const CROP_MARGIN = 30;

export interface MapHighlight {
  place: CampusPlace;
  color: string;
}

/** Drawing of the campus with highlighted places. Fills its parent; `aspect` crops it around the highlights. */
@Component({
    selector: 'app-campus-picture',
    templateUrl: './campus-picture.component.html',
    styleUrl: './campus-picture.component.css',
    standalone: false
})
export class CampusPictureComponent implements OnChanges {
  @Input() highlights: MapHighlight[] = [];
  /** Width divided by height of the crop. Without it the whole campus is shown. */
  @Input() aspect?: number;

  readonly size = CAMPUS_MAP_SIZE;
  viewBox = '';
  areas: { key: string; x: number; y: number; rx: number; ry: number; color: string }[] = [];

  ngOnChanges(): void {
    // Highlights at the same place are drawn as rings around each other
    this.areas = this.highlights.map(({ place, color }, index) => {
      const inside = this.highlights.slice(index + 1).filter(other => other.place === place).length;
      const { x, y, rx, ry } = place.area;
      return { key: `${place.id} ${color} ${inside}`, x, y, rx: rx + inside * RING_WIDTH, ry: ry + inside * RING_WIDTH, color };
    });
    this.viewBox = this.crop().map(value => Math.round(value)).join(' ');
  }

  private crop(): number[] {
    const { width, height } = this.size;
    const { areas, aspect } = this;
    if (!aspect) return [0, 0, width, height];

    const left = Math.min(width, ...areas.map(area => area.x - area.rx));
    const right = Math.max(0, ...areas.map(area => area.x + area.rx));
    const top = Math.min(height, ...areas.map(area => area.y - area.ry));
    const bottom = Math.max(0, ...areas.map(area => area.y + area.ry));
    const wanted = areas.length ? Math.max(right - left, (bottom - top) * aspect) + 2 * CROP_MARGIN : width;
    const cropWidth = Math.min(wanted, width, height * aspect);
    const cropHeight = cropWidth / aspect;
    // Inside the drawing, as near to the middle of the highlights as possible
    const x = Math.min(Math.max((left + right - cropWidth) / 2, 0), width - cropWidth);
    const y = Math.min(Math.max((top + bottom - cropHeight) / 2, 0), height - cropHeight);
    return [x, y, cropWidth, cropHeight];
  }
}
