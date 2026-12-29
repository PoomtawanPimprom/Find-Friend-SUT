import { Component, inject, OnInit } from '@angular/core';
import { MapHighlight } from '../../components/campus-picture/campus-picture.component';
import { CampusService, Person } from '../../service/campus/campus.service';
import { SessionService } from '../../service/session/session.service';
import { CAMPUS_PLACES, CampusPlace } from '../../shared/campus-places';
import { ALL_INSTITUTES, INSTITUTE_MENU, matchesUserFilter } from '../../shared/institutes';
import { PlannedEvent } from '../../shared/plan';
import { studyText } from '../../shared/profile-text';
import { buildWeek, WeekDay } from '../../shared/week';

/** The people who go to one place, and what for. */
interface Meeting {
  id: string;
  title: string;
  events: PlannedEvent[];
  people: Person[];
  highlights: MapHighlight[];
}

/** Finds new friends by where they will be in the coming seven days. */
@Component({
    selector: 'app-friend-info',
    templateUrl: './friend-info.component.html',
    styleUrl: './friend-info.component.css',
    standalone: false
})
export class FriendInfoComponent implements OnInit {
  private campusService = inject(CampusService);
  private userId = inject(SessionService).userObjectId;

  private people: Person[] = [];
  readonly institutes = INSTITUTE_MENU.map(({ name }) => name);
  readonly allInstitutes = ALL_INSTITUTES;
  readonly studyText = studyText;

  state: 'loading' | 'ready' | 'failed' = 'loading';
  search = '';
  institute = ALL_INSTITUTES;
  /** Key of the chosen day, or empty for all seven. */
  dayKey = '';

  days: (WeekDay & { count: number })[] = [];
  /** How many people go somewhere on any of the days. */
  totalCount = 0;
  meetings: Meeting[] = [];
  /** People without plans, who are only listed when no day is chosen. */
  others: Person[] = [];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.state = 'loading';
    this.campusService.loadPeople().subscribe({
      next: (people) => {
        this.people = people.filter(({ user }) => user._id !== this.userId);
        this.state = 'ready';
        this.refresh();
      },
      error: (error) => {
        console.error('Error fetching people:', error);
        this.state = 'failed';
      }
    });
  }

  selectDay(key: string): void {
    this.dayKey = key;
    this.refresh();
  }

  refresh(): void {
    const people = this.people.filter(({ user }) =>
      matchesUserFilter(user, this.institute, this.search.trim()));
    this.days = buildWeek(new Date()).map(day => ({
      ...day,
      count: people.filter(({ plans }) => plans.some(item => item.day.key === day.key)).length
    }));
    this.totalCount = people.filter(({ plans }) => plans.length).length;

    const places: (CampusPlace | undefined)[] = [...CAMPUS_PLACES, undefined];
    this.meetings = places
      .map(place => this.meetAt(place, people))
      .filter(meeting => meeting.people.length)
      .sort((a, b) => b.people.length - a.people.length);
    this.others = this.dayKey ? [] : people.filter(({ plans }) => !plans.length);
  }

  private meetAt(place: CampusPlace | undefined, people: Person[]): Meeting {
    const isHere = (item: PlannedEvent) => item.place === place && (!this.dayKey || item.day.key === this.dayKey);
    const here = people.filter(({ plans }) => plans.some(isHere));
    const events = [...new Set(here.flatMap(({ plans }) => plans.filter(isHere)))]
      .sort((a, b) => a.event.date_time.localeCompare(b.event.date_time));
    const colors = [...new Set(events.map(({ day }) => day.color))];
    return {
      id: place?.id ?? 'other',
      title: place?.name ?? 'ที่อื่นใน มทส.',
      events,
      people: here,
      highlights: place ? colors.map(color => ({ place, color })) : []
    };
  }
}
