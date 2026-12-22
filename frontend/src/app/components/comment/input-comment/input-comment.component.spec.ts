import { ComponentFixture, TestBed } from '@angular/core/testing';

import { testingConfig } from '../../../../testing/testing-config';
import { InputCommentComponent } from './input-comment.component';

describe('InputCommentComponent', () => {
  let component: InputCommentComponent;
  let fixture: ComponentFixture<InputCommentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule(testingConfig)
    .compileComponents();

    fixture = TestBed.createComponent(InputCommentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
