import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '../../service/session/session.service';
import { AlertState } from '../../shared/alert-state';

@Component({
    selector: 'app-navbar',
    templateUrl: './navbar.component.html',
    styleUrl: './navbar.component.css',
    standalone: false
})
export class NavbarComponent implements OnInit {

  username: string = '';
  readonly alert = new AlertState();

  constructor(private router: Router, private session: SessionService) { }

  ngOnInit(): void {
    this.username = this.session.username?.toUpperCase() ?? '';
  }

  onViewProfile(): void {
    this.router.navigate(['/profile']);
  }

  onLogout(): void {
    this.session.clear();
    this.alert.flash('ออกจากระบบสำเร็จ', () => this.router.navigate(['/']));
  }
}
