import { Component } from '@angular/core';
import { CAMPUS_PLACES } from '../../shared/campus-places';
import { MapHighlight } from '../campus-picture/campus-picture.component';
import { MapPin } from '../campus-map/campus-map.component';
import { buildWeek } from '../../shared/week';

/** Frame of the pages for visitors who are not signed in: the page's content beside the campus map. */
@Component({
    selector: 'app-welcome',
    templateUrl: './welcome.component.html',
    styleUrl: './welcome.component.css',
    standalone: false
})
export class WelcomeComponent {
  readonly pins: MapPin[] = CAMPUS_PLACES.map(place => ({ place, selected: false, chips: [] }));
  readonly highlights: MapHighlight[] = buildWeek(new Date(2027, 0, 11))
    .slice(0, CAMPUS_PLACES.length)
    .map(({ color }, index) => ({ place: CAMPUS_PLACES[index], color }));
}
