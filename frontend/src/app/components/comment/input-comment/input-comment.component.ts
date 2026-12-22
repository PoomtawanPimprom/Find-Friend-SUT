import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { CustomValidators } from '../../../customs/customValidators';
import { FORBIDDEN_WORDS } from '../../../customs/forbiddenWords';
import { commentInterface } from '../../../interfaces/comment.model';
import { CommentService } from '../../../service/comment/comment.service';
import { SessionService } from '../../../service/session/session.service';

const MAX_COMMENT_LENGTH = 100;

@Component({
    selector: 'component-input-comment',
    templateUrl: './input-comment.component.html',
    styleUrl: './input-comment.component.css',
    standalone: false
})
export class InputCommentComponent implements OnInit {
  readonly newCommentForm: FormGroup = this.fb.group({ inputComment: this.commentControl() });
  readonly editCommentForm: FormGroup = this.fb.group({ Commentupdate: this.commentControl() });
  readonly replyForm: FormGroup = this.fb.group({ replyComment: this.commentControl() });

  comments: commentInterface[] = [];
  isPreviewVisible: boolean = false;

  private commentIdToEdit!: string;
  private commentIdToDelete!: string;
  private eventObjectId!: string;
  private currentUserId: string | null = this.session.userObjectId;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private commentService: CommentService,
    private session: SessionService,
  ) { }

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.eventObjectId = params.get('id')!;
    });
    this.fetchComments();
  }

  isCurrentUser(userObjectId: string): boolean {
    return this.currentUserId === userObjectId;
  }

  togglePreview(): void {
    this.isPreviewVisible = !this.isPreviewVisible;
  }

  createComment(): void {
    const comment = this.newCommentForm.value.inputComment;
    if (comment === '') return;

    this.commentService.createComment({
      comment,
      event_objectId: this.eventObjectId,
      object_userId: this.currentUserId
    }).subscribe(() => this.fetchComments());
    this.newCommentForm.reset();
  }

  createReply(parentCommentId: string): void {
    const comment = this.replyForm.value.replyComment;
    if (comment === '') return;

    this.commentService.createReplyComment({
      objParentComment: parentCommentId,
      comment,
      object_userId: this.currentUserId
    }).subscribe(() => this.fetchComments());
    this.replyForm.reset();
  }

  selectCommentToEdit(commentId: string): void {
    this.commentIdToEdit = commentId;
  }

  fillEditForm(comment: string): void {
    this.editCommentForm.setValue({ Commentupdate: comment });
  }

  updateComment(): void {
    this.commentService.updateComment(this.commentIdToEdit, this.editCommentForm.value.Commentupdate)
      .subscribe(() => this.fetchComments());
    this.editCommentForm.reset();
  }

  selectCommentToDelete(commentId: string): void {
    this.commentIdToDelete = commentId;
  }

  deleteComment(): void {
    this.commentService.deleteCommentByObID(this.commentIdToDelete)
      .subscribe(() => this.fetchComments());
  }

  private fetchComments(): void {
    this.commentService.getCommentByEventObjectId(this.eventObjectId)
      .subscribe(comments => this.comments = comments);
  }

  private commentControl() {
    return ['', [
      Validators.required,
      CustomValidators.forbiddenWords(FORBIDDEN_WORDS),
      CustomValidators.maxLength(MAX_COMMENT_LENGTH)
    ]];
  }
}
