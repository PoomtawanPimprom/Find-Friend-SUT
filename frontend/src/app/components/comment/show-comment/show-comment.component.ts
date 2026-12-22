import { Component, Input, OnInit } from '@angular/core';
import { userInterface } from '../../../interfaces/user.model';
import { ProfileService } from '../../../service/profile/profile.service';
import { SessionService } from '../../../service/session/session.service';

/** Preview of the comment being written, shown with the current user's name and picture. */
@Component({
    selector: 'component-show-comment',
    templateUrl: './show-comment.component.html',
    styleUrl: './show-comment.component.css',
    standalone: false
})
export class ShowCommentComponent implements OnInit {
  @Input() comment: string = '';
  user!: userInterface;

  constructor(private profileService: ProfileService, private session: SessionService) { }

  ngOnInit(): void {
    this.profileService.getUserByObjectId(String(this.session.userObjectId))
      .subscribe(user => this.user = user);
  }
}
