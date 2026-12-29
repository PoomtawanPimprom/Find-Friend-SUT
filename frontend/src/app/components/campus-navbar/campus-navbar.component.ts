import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '../../service/session/session.service';

/** Navigation of the pages for signed-in users. On a phone the menu is a tab bar at the bottom of the screen. */
@Component({
    selector: 'app-campus-navbar',
    templateUrl: './campus-navbar.component.html',
    styleUrl: './campus-navbar.component.css',
    standalone: false
})
export class CampusNavbarComponent {
  private router = inject(Router);
  private session = inject(SessionService);

  readonly username = this.session.username?.toUpperCase() ?? '';
  readonly menu = [
    {
      link: '/main', name: 'แผนที่กิจกรรม', shortName: 'แผนที่',
      icon: 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12ZM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z'
    },
    {
      link: '/event', name: 'กิจกรรมทั้งหมด', shortName: 'ทั้งหมด',
      icon: 'M4 6h16M4 12h16M4 18h16'
    },
    {
      link: '/friendInfo', name: 'หาเพื่อน', shortName: 'หาเพื่อน',
      icon: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21c0-5 3-7 7-7s7 2 7 7M17 4a4 4 0 0 1 0 7M19 14c2 1 3 3 3 7'
    },
    {
      link: '/friend', name: 'เพื่อนและคำขอ', shortName: 'เพื่อน',
      icon: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21c0-5 3-7 7-7 2 0 3 .5 4 1M15 18l2.5 2.5L22 16'
    },
    {
      link: '/event/myevent', name: 'กิจกรรมของฉัน', shortName: 'ของฉัน',
      icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-5 4-7 8-7s8 2 8 7'
    },
  ];

  onLogout(): void {
    this.session.clear();
    this.router.navigate(['/']);
  }
}
