import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MapHighlight, MapPin } from '../../components/campus-map/campus-map.component';
import { Event } from '../../interfaces/event.model';
import { EventMember, JOINED_STATUS } from '../../interfaces/participant.model';
import { EventService } from '../../service/event/event.service';
import { ParticipantService } from '../../service/participant/participant.service';
import { SessionService } from '../../service/session/session.service';
import { CAMPUS_PLACES, CampusPlace, findCampusPlace } from '../../shared/campus-places';
import { addDays, buildWeek, parseDateKey, startOfWeek, toDateKey, toTimeLabel, WeekDay, weekLabel } from '../../shared/week';

/** Events listed under a day before the rest is folded into "+ อีก n". */
const EVENTS_PER_DAY = 3;
const CHIPS_PER_PIN = 2;
const FACES_PER_EVENT = 5;

/** An event with what the week and the map need to know about it. */
interface PlannedEvent {
  event: Event;
  day: WeekDay;
  time: string;
  place?: CampusPlace;
  hasStarted: boolean;
  isMine: boolean;
}

type Selection =
  // onlyDay: leave the pins of the other days out of the map
  | { type: 'day'; key: string; onlyDay: boolean }
  | { type: 'place'; id: string }
  | { type: 'event'; id: string };

/** Home page: the events of one week, by day and on the campus map. */
@Component({
    selector: 'app-main',
    templateUrl: './main.component.html',
    styleUrl: './main.component.css',
    standalone: false
})
export class MainComponent implements OnInit {
  private eventService = inject(EventService);
  private participantService = inject(ParticipantService);
  private userId = inject(SessionService).userObjectId || '';
  private requestedDate = parseDateKey(inject(ActivatedRoute).snapshot.queryParamMap.get('date'));

  private events: Event[] = [];
  private monday = startOfWeek(this.requestedDate ?? new Date());
  private planned: PlannedEvent[] = [];
  private selection: Selection = { type: 'day', key: toDateKey(this.requestedDate ?? new Date()), onlyDay: false };

  state: 'loading' | 'ready' | 'failed' = 'loading';
  weekLabel = '';
  days: (WeekDay & { selected: boolean; events: PlannedEvent[]; hiddenCount: number })[] = [];
  shown: PlannedEvent[] = [];
  heading = '';
  pins: MapPin[] = [];
  highlights: MapHighlight[] = [];

  /** Who joined, by event id. Loaded when the event is shown. */
  members: Record<string, EventMember[] | undefined> = {};
  savingEventId = '';
  joinError = '';

  ngOnInit(): void {
    this.refresh();
    this.loadEvents();
  }

  loadEvents(): void {
    this.state = 'loading';
    this.eventService.getEvents().subscribe({
      next: (events) => {
        this.events = events;
        this.state = 'ready';
        this.planWeek();
        if (!this.requestedDate) this.selectNextEventDay();
        this.refresh();
      },
      error: (error) => {
        console.error('Error fetching events:', error);
        this.state = 'failed';
      }
    });
  }

  get isCurrentWeek(): boolean {
    return toDateKey(this.monday) === toDateKey(startOfWeek(new Date()));
  }

  changeWeek(weeks: number): void {
    this.showWeek(addDays(this.monday, weeks * 7));
  }

  showCurrentWeek(): void {
    this.showWeek(startOfWeek(new Date()));
  }

  /** Shows one day on the map. Choosing the same day again brings the whole week back. */
  selectDay(day: WeekDay): void {
    const { selection } = this;
    const isOnlyDay = selection.type === 'day' && selection.key === day.key && selection.onlyDay;
    this.select({ type: 'day', key: day.key, onlyDay: !isOnlyDay });
  }

  selectPlace(place: CampusPlace): void {
    this.select({ type: 'place', id: place.id });
  }

  selectEvent({ event }: PlannedEvent): void {
    this.select({ type: 'event', id: event._id });
  }

  isShown(item: PlannedEvent): boolean {
    return this.shown.includes(item);
  }

  hasJoined({ event }: PlannedEvent): boolean {
    return !!this.members[event._id]?.some(member => member._id === this.userId);
  }

  faces({ event }: PlannedEvent): EventMember[] {
    return (this.members[event._id] ?? []).slice(0, FACES_PER_EVENT);
  }

  /** Example: "บอส ต้นกล้า และอีก 3 คน ไป" */
  membersLabel({ event }: PlannedEvent): string {
    const members = this.members[event._id];
    if (!members) return '';
    if (members.length === 0) return 'ยังไม่มีใครลงชื่อไป';
    const names = members.slice(0, FACES_PER_EVENT).map(member => member._id === this.userId ? 'ฉัน' : member.name);
    const others = members.length - names.length;
    return `${names.join(' ')}${others ? ` และอีก ${others} คน` : ''} ไป`;
  }

  toggleJoin(item: PlannedEvent): void {
    const eventId = item.event._id;
    if (!this.userId || this.savingEventId) return;

    this.savingEventId = eventId;
    this.joinError = '';
    const request = this.hasJoined(item)
      ? this.participantService.leaveEvent(this.userId, eventId)
      // The backend assigns the real participantId
      : this.participantService.joinEvent({ participantId: 0, member: this.userId, eventId, status: JOINED_STATUS });

    request.subscribe({
      next: () => {
        this.savingEventId = '';
        this.loadMembers(eventId);
      },
      error: (error) => {
        console.error('Error updating participation:', error);
        this.savingEventId = '';
        this.joinError = eventId;
      }
    });
  }

  private showWeek(monday: Date): void {
    this.monday = monday;
    this.selection = { type: 'day', key: toDateKey(this.isCurrentWeek ? new Date() : monday), onlyDay: false };
    this.planWeek();
    this.selectNextEventDay();
    this.refresh();
  }

  private select(selection: Selection): void {
    this.selection = selection;
    this.refresh();
  }

  /** Opens the week on the first day that still has something to join, or else on any day with events. */
  private selectNextEventDay(): void {
    const next = this.planned.find(item => !item.hasStarted) ?? (this.isCurrentWeek ? undefined : this.planned[0]);
    if (next) this.selection = { type: 'day', key: next.day.key, onlyDay: false };
  }

  private planWeek(): void {
    const now = new Date();
    const days = new Map(buildWeek(this.monday, now).map(day => [day.key, day]));
    this.planned = this.events
      .map(event => ({ event, date: new Date(event.date_time) }))
      .filter(({ date }) => !isNaN(date.getTime()))
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .flatMap(({ event, date }) => {
        const day = days.get(toDateKey(date));
        if (!day) return [];
        return [{
          event,
          day,
          time: toTimeLabel(date),
          place: findCampusPlace(event.location),
          hasStarted: date < now,
          isMine: event.creator === this.userId
        }];
      });
  }

  /** Works out everything the page shows from the week and the selection. */
  private refresh(): void {
    const { selection } = this;
    this.weekLabel = weekLabel(this.monday);
    this.shown = this.planned.filter(item =>
      selection.type === 'day' ? item.day.key === selection.key
        : selection.type === 'place' ? item.place?.id === selection.id
          : item.event._id === selection.id);

    this.days = buildWeek(this.monday).map(day => {
      const events = this.planned.filter(item => item.day.key === day.key);
      const selected = selection.type === 'day' && selection.key === day.key;
      // Everything is listed once the day is opened
      const visible = selected || events.length <= EVENTS_PER_DAY ? events : events.slice(0, EVENTS_PER_DAY);
      return { ...day, selected, events: visible, hiddenCount: events.length - visible.length };
    });

    const onMap = selection.type === 'day' && selection.onlyDay ? this.shown : this.planned;
    this.pins = CAMPUS_PLACES.flatMap(place => {
      const here = onMap.filter(item => item.place === place);
      if (here.length === 0) return [];
      const chips = here.slice(0, CHIPS_PER_PIN).map(item => ({
        text: `${item.day.shortName} ${item.time}`,
        color: item.day.color
      }));
      if (here.length > CHIPS_PER_PIN) {
        chips.push({ text: `+${here.length - CHIPS_PER_PIN}`, color: '#fff' });
      }
      return [{ place, chips, selected: this.shown.some(item => item.place === place) }];
    });
    this.highlights = this.buildHighlights();
    this.heading = this.buildHeading();
    this.shown.forEach(({ event }) => {
      if (!this.members[event._id]) this.loadMembers(event._id);
    });
  }

  /** One highlight for each day at each place, however many events there are. */
  private buildHighlights(): MapHighlight[] {
    const highlights: MapHighlight[] = [];
    for (const { place, day } of this.shown) {
      if (place && !highlights.some(other => other.place === place && other.color === day.color)) {
        highlights.push({ place, color: day.color });
      }
    }
    return highlights;
  }

  private buildHeading(): string {
    const { selection } = this;
    const count = `มี ${this.shown.length} กิจกรรม`;
    if (selection.type === 'event') return 'กิจกรรมที่เลือก';
    if (selection.type === 'place') return `${this.shown[0]?.place?.name ?? ''} ${count}`;

    const day = this.days.find(({ key }) => key === selection.key);
    return `${day?.name} ${day?.dateLabel} ${this.shown.length ? count : 'ยังไม่มีกิจกรรม'}`;
  }

  private loadMembers(eventId: string): void {
    this.participantService.getEventMembers(eventId).subscribe({
      next: (members) => this.members[eventId] = members,
      error: (error) => console.error('Error fetching participants:', error)
    });
  }
}
