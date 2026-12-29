import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';

import { ME, user } from '../../../../testing/campus-data';
import { testingConfig } from '../../../../testing/testing-config';
import { API_BASE_URL } from '../../../config/api.config';
import { SessionService } from '../../../service/session/session.service';
import { InputCommentComponent } from './input-comment.component';

describe('InputCommentComponent', () => {
  let fixture: ComponentFixture<InputCommentComponent>;
  let http: HttpTestingController;

  const page = () => fixture.nativeElement as HTMLElement;
  const click = (text: string) => {
    Array.from(page().querySelectorAll('button')).find(button => button.textContent!.trim() === text)!.click();
    fixture.detectChanges();
  };
  const type = (id: string, value: string) => {
    const field = page().querySelector<HTMLTextAreaElement>(`#${id}`)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const answerComments = () => {
    http.expectOne(`${API_BASE_URL}/comment/event-1`).flush([
      { _id: 'c1', comment: 'first', userId: user('a'), replies: [{ _id: 'r1', comment: 'mine', userId: user(ME) }] },
      { _id: 'c2', comment: 'second', userId: null, replies: [] },
    ]);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule(testingConfig).compileComponents();
    TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { paramMap: convertToParamMap({ id: 'event-1' }) } } });
    spyOnProperty(TestBed.inject(SessionService), 'userObjectId').and.returnValue(ME);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(InputCommentComponent);
    fixture.detectChanges();
    answerComments();
  });

  afterEach(() => http.verify());

  it('shows comments of accounts that are gone, and offers changes only to the author', () => {
    expect(page().textContent).toContain('ผู้ใช้ที่ลบบัญชีแล้ว');
    expect(Array.from(page().querySelectorAll('.actions'), e => e.textContent!.replace(/\s+/g, ' ').trim()))
      .toEqual(['ตอบกลับ', 'แก้ไขลบ', 'ตอบกลับ']);
  });

  it('posts a comment, but not an empty one', () => {
    click('โพสต์ความคิดเห็น');
    expect(page().querySelector('#new-comment-error')!.textContent).toBe('พิมพ์ความคิดเห็นก่อน');
    type('new-comment', 'hello');
    click('โพสต์ความคิดเห็น');
    const request = http.expectOne(`${API_BASE_URL}/comment`);
    expect(request.request.body).toEqual({ comment: 'hello', event_objectId: 'event-1', object_userId: ME });
    request.flush({});
    answerComments();
    expect(page().querySelector<HTMLTextAreaElement>('#new-comment')!.value).toBe('');
  });

  it('does not claim that there are no comments when loading them fails', () => {
    spyOn(console, 'error');
    fixture = TestBed.createComponent(InputCommentComponent);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/comment/event-1`).flush(null, { status: 500, statusText: 'x' });
    fixture.detectChanges();
    expect(page().textContent).not.toContain('ยังไม่มีใครแสดงความคิดเห็น');
    click('โหลดความคิดเห็นอีกครั้ง');
    answerComments();
    expect(page().querySelectorAll('article').length).toBe(2);
  });

  it('says so when the event was deleted before posting', () => {
    spyOn(console, 'error');
    type('new-comment', 'hello');
    click('โพสต์ความคิดเห็น');
    http.expectOne(`${API_BASE_URL}/comment`).flush(null, { status: 404, statusText: 'x' });
    fixture.detectChanges();
    expect(page().querySelector('[role=alert]')!.textContent).toBe('กิจกรรมนี้ถูกลบไปแล้ว');
  });

  it('answers the comment whose button was used', () => {
    click('ตอบกลับ');
    expect(page().querySelectorAll('#open-text').length).toBe(1);
    type('open-text', 'reply');
    click('ส่งคำตอบ');
    const request = http.expectOne(`${API_BASE_URL}/comment/reply`);
    expect(request.request.body).toEqual({ objParentComment: 'c1', comment: 'reply', object_userId: ME });
    request.flush({});
    answerComments();
    expect(page().querySelector('#open-text')).toBeNull();
  });

  it('starts an edit with the old text, and deletes only after asking', () => {
    click('แก้ไข');
    expect(page().querySelector<HTMLTextAreaElement>('#open-text')!.value).toBe('mine');
    click('ยกเลิก');
    click('ลบ');
    http.expectNone({ method: 'DELETE' });
    click('ลบความคิดเห็น');
    http.expectOne(`${API_BASE_URL}/comment/r1`).flush('');
    answerComments();
  });
});
