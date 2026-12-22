import { ComponentFixture, TestBed } from '@angular/core/testing';

import { testingConfig } from '../../../testing/testing-config';
import { FriendInfoComponent } from './friend-info.component';

describe('FriendInfoComponent', () => {
  let component: FriendInfoComponent;
  let fixture: ComponentFixture<FriendInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      ...testingConfig,
      declarations: [FriendInfoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FriendInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
