import { Directive, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Event } from '../interfaces/event.model';
import { EventService } from '../service/event/event.service';

/** Search and pagination shared by the "all events" and "my events" pages. */
@Directive()
export abstract class EventListBase {
  protected router = inject(Router);
  protected eventService = inject(EventService);

  events: Event[] = [];
  filteredEvents: Event[] = [];
  searchTerm: string = '';
  currentPage: number = 1;
  itemsPerPage: number = 6;
  totalPages: number = 0;
  maxVisiblePages: number = 4;

  protected setEvents(events: Event[]): void {
    this.events = events;
    this.totalPages = Math.ceil(events.length / this.itemsPerPage);
    this.updatePaginatedEvents();
  }

  onSearchEvent(): void {
    this.filteredEvents = this.events.filter(event => event.name.includes(this.searchTerm));
    // All matches are shown at once, so there is at most one page
    this.totalPages = this.filteredEvents.length > 0 ? 1 : 0;
    this.currentPage = 1;
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updatePaginatedEvents();
    }
  }

  getVisiblePages(): number[] {
    const startPage = Math.max(1, this.currentPage - Math.floor(this.maxVisiblePages / 2));
    const endPage = Math.min(this.totalPages, startPage + this.maxVisiblePages - 1);
    const pages = [];

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  onEventInfo(eventObjId: string): void {
    this.router.navigate([`/event/info/${eventObjId}`]);
  }

  private updatePaginatedEvents(): void {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    this.filteredEvents = this.events.slice(startIndex, startIndex + this.itemsPerPage);
  }
}
