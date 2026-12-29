import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormControl } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { CustomValidators } from '../../../customs/customValidators';
import { FORBIDDEN_WORDS } from '../../../customs/forbiddenWords';
import { commentInterface } from '../../../interfaces/comment.model';
import { CommentService } from '../../../service/comment/comment.service';
import { SessionService } from '../../../service/session/session.service';

const MAX_COMMENT_LENGTH = 100;

/** Comments on the event in the address, with their replies. */
@Component({
    selector: 'component-input-comment',
    templateUrl: './input-comment.component.html',
    styleUrl: './input-comment.component.css',
    standalone: false
})
export class InputCommentComponent implements OnInit {
  private fb = inject(FormBuilder);
  private commentService = inject(CommentService);
  private currentUserId = inject(SessionService).userObjectId;
  private eventObjectId = inject(ActivatedRoute).snapshot.paramMap.get('id') || '';

  readonly newComment = this.commentControl();
  /** Text of the reply or the edit that is open. */
  readonly openText = this.commentControl();
  /** The one comment that is being answered, edited or deleted. */
  open?: { action: 'reply' | 'edit' | 'delete'; id: string };

  state: 'loading' | 'ready' | 'failed' = 'loading';
  comments: commentInterface[] = [];
  saving = false;
  /** Where and why saving went wrong. */
  failed?: { part: 'new' | 'open'; text: string };

  ngOnInit(): void {
    this.fetchComments();
  }

  isMine({ userId }: commentInterface): boolean {
    return !!userId && userId._id === this.currentUserId;
  }

  isOpen(action: 'reply' | 'edit' | 'delete', { _id }: commentInterface): boolean {
    return this.open?.action === action && this.open.id === _id;
  }

  start(action: 'reply' | 'edit' | 'delete', { _id, comment }: commentInterface): void {
    this.open = { action, id: _id };
    this.failed = undefined;
    this.openText.reset(action === 'edit' ? comment : '');
  }

  cancel(): void {
    this.open = undefined;
  }

  /** Message under a text field, once there is something wrong with what was typed. */
  errorOf(control: FormControl<string>): string {
    if (control.hasError('forbiddenWords')) return 'ความคิดเห็นมีคำหยาบ ลองเปลี่ยนคำ';
    if (control.hasError('maxLength')) return `ยาวได้ไม่เกิน ${MAX_COMMENT_LENGTH} ตัวอักษร`;
    return control.touched && control.hasError('required') ? 'พิมพ์ความคิดเห็นก่อน' : '';
  }

  createComment(): void {
    this.newComment.markAsTouched();
    if (this.newComment.invalid) return;
    this.save('new', this.commentService.createComment({
      comment: this.newComment.value,
      event_objectId: this.eventObjectId,
      object_userId: this.currentUserId
    }));
  }

  /** Sends the open reply, edit or deletion. */
  saveOpen(): void {
    if (!this.open) return;
    const { action, id } = this.open;
    if (action === 'delete') {
      this.save('open', this.commentService.deleteCommentByObID(id));
      return;
    }

    this.openText.markAsTouched();
    if (this.openText.invalid) return;
    const comment = this.openText.value;
    this.save('open', action === 'edit'
      ? this.commentService.updateComment(id, comment)
      : this.commentService.createReplyComment({ objParentComment: id, comment, object_userId: this.currentUserId }));
  }

  private save(part: 'new' | 'open', request: Observable<unknown>): void {
    if (this.saving) return;
    this.saving = true;
    this.failed = undefined;
    request.subscribe({
      next: () => {
        this.saving = false;
        if (part === 'new') this.newComment.reset();
        else this.open = undefined;
        this.fetchComments();
      },
      error: (error) => {
        console.error('Error saving comment:', error);
        this.saving = false;
        this.failed = {
          part,
          text: error.status !== 404 ? 'บันทึกไม่สำเร็จ ลองอีกครั้ง'
            : part === 'new' ? 'กิจกรรมนี้ถูกลบไปแล้ว' : 'ความคิดเห็นนี้ถูกลบไปแล้ว'
        };
      }
    });
  }

  fetchComments(): void {
    this.commentService.getCommentByEventObjectId(this.eventObjectId).subscribe({
      next: (comments) => {
        this.comments = comments;
        this.state = 'ready';
      },
      error: (error) => {
        console.error('Error fetching comments:', error);
        this.state = 'failed';
      }
    });
  }

  private commentControl(): FormControl<string> {
    return this.fb.nonNullable.control('', [
      CustomValidators.requiredText,
      CustomValidators.forbiddenWords(FORBIDDEN_WORDS),
      CustomValidators.maxLength(MAX_COMMENT_LENGTH)
    ]);
  }
}
