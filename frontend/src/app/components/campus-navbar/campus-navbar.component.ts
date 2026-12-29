import { Component } from '@angular/core';
import { NavbarComponent } from '../navbar/navbar.component';

/** Navigation bar of the pages that have the campus-map design. The other pages still use `app-navbar`. */
@Component({
    selector: 'app-campus-navbar',
    templateUrl: './campus-navbar.component.html',
    styleUrl: './campus-navbar.component.css',
    standalone: false
})
export class CampusNavbarComponent extends NavbarComponent { }
