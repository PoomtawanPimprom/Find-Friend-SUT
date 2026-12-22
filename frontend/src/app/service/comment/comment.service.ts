import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { commentInterface } from '../../interfaces/comment.model';
import { ApiService } from '../api/api.service';

@Injectable({
  providedIn: 'root'
})
export class CommentService {

  constructor(private api: ApiService) { }

  getCommentByEventObjectId(eventObjectId: string): Observable<commentInterface[]> {
    return this.api.get<commentInterface[]>(`/comment/${eventObjectId}`);
  }

  createComment(commentData: any): Observable<any> {
    return this.api.post('/comment', commentData);
  }

  createReplyComment(commentReplyData: any): Observable<any> {
    return this.api.post('/comment/reply', commentReplyData);
  }

  updateComment(commentId: string, comment: string): Observable<any> {
    return this.api.put(`/comment/edit/${commentId}`, { comment });
  }

  deleteCommentByObID(commentId: string): Observable<any> {
    return this.api.delete(`/comment/${commentId}`);
  }

}
