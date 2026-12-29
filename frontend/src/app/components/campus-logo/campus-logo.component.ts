import { Component } from '@angular/core';

@Component({
    selector: 'app-campus-logo',
    template: `
      <svg width="24" height="30" viewBox="0 0 24 30" aria-hidden="true">
        <path d="M12 0C5 0 0 5 0 12c0 8 12 18 12 18s12-10 12-18C24 5 19 0 12 0Z" fill="var(--accent)" />
        <path d="M7 11q5 6 10 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" />
      </svg>`,
    styles: ':host { display: flex; }',
    standalone: false
})
export class CampusLogoComponent { }
