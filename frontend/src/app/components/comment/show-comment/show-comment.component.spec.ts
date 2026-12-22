import { ComponentFixture, TestBed } from '@angular/core/testing';

import { testingConfig } from '../../../../testing/testing-config';
import { ShowCommentComponent } from './show-comment.component';

describe('ShowCommentComponent', () => {
  let component: ShowCommentComponent;
  let fixture: ComponentFixture<ShowCommentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule(testingConfig)
    .compileComponents();

    fixture = TestBed.createComponent(ShowCommentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
