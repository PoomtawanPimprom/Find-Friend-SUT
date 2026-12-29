import { Component, inject, OnInit } from '@angular/core';
import { EventMember } from '../../interfaces/participant.model';
import { CampusService } from '../../service/campus/campus.service';
import { matchesSearch, PlannedEvent, upcomingFirst } from '../../shared/plan';

const PAGE_SIZE = 10;

/** All events: what is still to come, or what has been. */
@Component({
    selector: 'app-event',
    templateUrl: './event.component.html',
    styleUrl: './event.component.css',
    standalone: false
})
export class EventComponent implements OnInit {
  private campusService = inject(CampusService);

  private items: PlannedEvent[] = [];
  state: 'loading' | 'ready' | 'failed' = 'loading';
  members: Record<string, EventMember[]> = {};
  search = '';
  tabs = [{ past: false, name: 'กำลังจะมาถึง', count: 0 }, { past: true, name: 'ผ่านไปแล้ว', count: 0 }];
  showPast = false;
  limit = PAGE_SIZE;
  found: PlannedEvent[] = [];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.state = 'loading';
    this.campusService.loadPlans().subscribe({
      next: ({ items, members }) => {
        this.items = upcomingFirst(items);
        this.members = members;
        this.state = 'ready';
        this.refresh();
      },
      error: (error) => {
        console.error('Error fetching events:', error);
        this.state = 'failed';
      }
    });
  }

  selectTab(past: boolean): void {
    this.showPast = past;
    this.refresh();
  }

  showMore(): void {
    this.limit += PAGE_SIZE;
  }

  refresh(): void {
    const matching = this.items.filter(item => matchesSearch(item, this.search));
    this.tabs.forEach(tab => tab.count = matching.filter(item => item.hasStarted === tab.past).length);
    this.found = matching.filter(item => item.hasStarted === this.showPast);
    this.limit = PAGE_SIZE;
  }
}
