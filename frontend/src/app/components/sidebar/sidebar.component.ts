import { Component, EventEmitter, Output } from '@angular/core';
import { ALL_INSTITUTES, INSTITUTE_MENU } from '../../shared/institutes';

@Component({
    selector: 'app-sidebar',
    templateUrl: './sidebar.component.html',
    styleUrls: ['./sidebar.component.css'],
    standalone: false
})
export class SidebarComponent {

  readonly menu = INSTITUTE_MENU;
  selectedMenu: string = ALL_INSTITUTES;

  @Output() filterInstitute = new EventEmitter<string>();

  onFilterInstitute(institute: string): void {
    this.selectedMenu = institute;
    this.filterInstitute.emit(institute);
  }
}
