import { Component, OnInit } from '@angular/core';
import { userInterface } from '../../interfaces/user.model';
import { FriendService } from '../../service/friend/friend.service';

@Component({
    selector: 'app-main',
    templateUrl: './main.component.html',
    styleUrl: './main.component.css',
    standalone: false
})
export class MainComponent implements OnInit {
  users: userInterface[] = [];

  constructor(private friendService: FriendService) { }

  ngOnInit(): void {
    this.friendService.getAllUser().subscribe({
      next: (users) => this.users = users,
      error: (error) => console.error('Error fetching users:', error)
    });
  }
}
