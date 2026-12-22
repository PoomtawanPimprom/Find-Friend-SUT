import { ComponentFixture, TestBed } from '@angular/core/testing';

import { testingConfig } from '../../../testing/testing-config';
import { EventInfoComponent } from './event-info.component';

describe('EventInfoComponent', () => {
  let component: EventInfoComponent;
  let fixture: ComponentFixture<EventInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      ...testingConfig,
      declarations: [EventInfoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EventInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
