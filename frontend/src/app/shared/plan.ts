import { Event } from '../interfaces/event.model';
import { CampusPlace, findCampusPlace } from './campus-places';
import { describeDay, toTimeLabel, WeekDay } from './week';

/** An event with what the week, the lists and the map need to know about it. */
export interface PlannedEvent {
  event: Event;
  day: WeekDay;
  time: string;
  /** Not set when the location is not on the map. */
  place?: CampusPlace;
  hasStarted: boolean;
  isMine: boolean;
}

/** The events in order of time. Events without a real date are left out. */
export function planEvents(events: Event[], userId: string, now = new Date()): PlannedEvent[] {
  return events
    .map(event => ({ event, date: new Date(event.date_time) }))
    .filter(({ date }) => !isNaN(date.getTime()))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(({ event, date }) => ({
      event,
      day: describeDay(date, now),
      time: toTimeLabel(date),
      place: findCampusPlace(event.location),
      hasStarted: date < now,
      isMine: !!userId && event.creator === userId
    }));
}

/** What is still to come, soonest first, and then what has been, latest first. */
export function upcomingFirst(items: PlannedEvent[]): PlannedEvent[] {
  return [...items.filter(item => !item.hasStarted), ...items.filter(item => item.hasStarted).reverse()];
}

/** True when the name or the location contains the text. */
export function matchesSearch({ event }: PlannedEvent, search: string): boolean {
  return `${event.name} ${event.location}`.toLowerCase().includes(search.trim().toLowerCase());
}
