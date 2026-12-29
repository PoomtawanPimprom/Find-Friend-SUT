import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { MapHighlight } from '../../components/campus-picture/campus-picture.component';
import { CampusService, Person } from '../../service/campus/campus.service';
import { SessionService } from '../../service/session/session.service';
import { contactLinks, studyText } from '../../shared/profile-text';

/** Friends and friend requests, with the profile of one person: `/friend?person=<id>`. */
@Component({
    selector: 'app-friend',
    templateUrl: './friend.component.html',
    styleUrl: './friend.component.css',
    standalone: false
})
export class FriendComponent implements OnInit {
  private campusService = inject(CampusService);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  private userId = inject(SessionService).userObjectId;

  private people: Person[] = [];
  readonly studyText = studyText;

  state: 'loading' | 'ready' | 'failed' = 'loading';
  search = '';
  message = '';
  requests: Person[] = [];
  sent: Person[] = [];
  friends: Person[] = [];

  /** Person in the address. A phone shows either the lists or this person. */
  personId: string | null = null;
  /** Without a person in the address, the first one of the lists. */
  person?: Person;
  highlights: MapHighlight[] = [];
  links: { label: string; url: string }[] = [];

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      this.personId = params.get('person');
      this.message = '';
      this.showPerson();
    });
    this.load();
  }

  load(): void {
    this.state = 'loading';
    this.campusService.loadPeople().subscribe({
      next: (people) => {
        this.people = people;
        this.state = 'ready';
        this.refresh();
        this.showPerson();
      },
      error: (error) => {
        console.error('Error fetching friends:', error);
        this.state = 'failed';
      }
    });
  }

  refresh(): void {
    const search = this.search.trim().toLowerCase();
    const found = this.people.filter(({ user }) =>
      user._id !== this.userId && `${user.name} ${user.institute ?? ''}`.toLowerCase().includes(search));
    this.requests = found.filter(({ relation }) => relation === 'request');
    this.sent = found.filter(({ relation }) => relation === 'sent');
    this.friends = found.filter(({ relation }) => relation === 'friend');
  }

  onChanged(message: string): void {
    this.message = message;
    this.refresh();
  }

  private showPerson(): void {
    this.person = this.personId
      ? this.people.find(({ user }) => user._id === this.personId)
      : this.requests[0] ?? this.friends[0] ?? this.sent[0];
    this.links = this.person ? contactLinks(this.person.user) : [];
    this.highlights = [];
    for (const { place, day } of this.person?.plans ?? []) {
      if (place && !this.highlights.some(other => other.place === place && other.color === day.color)) {
        this.highlights.push({ place, color: day.color });
      }
    }
  }
}
